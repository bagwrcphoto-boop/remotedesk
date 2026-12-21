package main

// ตัวสร้างไฟล์ติดตั้ง — สร้างได้อิสระ ตั้งค่าได้ 12 อย่างต่อหนึ่งงาน
//
// หลักการ: ตัวติดตั้งถือแค่ 3 ค่า (รหัสงาน, ปิดอัปเดตอัตโนมัติ, วันหมดอายุของไฟล์)
// ที่เหลือ (กลุ่ม, ชื่อนำหน้า, สคริปต์, หมายเหตุ) แอดมินจัดการให้ตอนเครื่องลูกรายงานเข้ามาครั้งแรก
// จึงใช้ระบบกลุ่มกับระบบสคริปต์ที่มีอยู่แล้วได้เลย และไฟล์ติดตั้งไม่บวม

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

type mkBatch struct {
	ID       string    `json:"id"`
	Name     string    `json:"name"`              // ชื่องาน
	Customer string    `json:"cust,omitempty"`    // ลูกค้า / ผู้ติดต่อ
	Phone    string    `json:"phone,omitempty"`   //
	Note     string    `json:"note,omitempty"`    // หมายเหตุ
	File     string    `json:"file"`              // ชื่อไฟล์ที่สร้าง
	Dir      string    `json:"dir,omitempty"`     // โฟลเดอร์ที่เก็บ
	KeyID    string    `json:"keyId,omitempty"`   // id กุญแจ Tailscale (ไว้เพิกถอน)
	Created  time.Time `json:"created"`           //
	KeyExp   time.Time `json:"keyExp"`            // กุญแจหมดอายุ
	FileExp  time.Time `json:"fileExp,omitempty"` // ตัวไฟล์หมดอายุ (ศูนย์ = ไม่หมด)
	Quota    int       `json:"quota"`             // ลงได้กี่เครื่อง (0 = ไม่จำกัด)
	Used     []string  `json:"used,omitempty"`    // IP เครื่องที่ลงจากไฟล์นี้
	Revoked  bool      `json:"revoked,omitempty"` //
	GroupID  string    `json:"groupId,omitempty"` // ลงเสร็จเข้ากลุ่มนี้
	Prefix   string    `json:"prefix,omitempty"`  // ชื่อเครื่องนำหน้า
	NoUpd    bool      `json:"noUpd,omitempty"`   // ปิดอัปเดตอัตโนมัติบนเครื่องลูก
	Scripts  []int64   `json:"scripts,omitempty"` // id สคริปต์ในคลัง ให้รันหลังลงเสร็จ
	PwMode   string    `json:"pwMode,omitempty"`  // shared | random | manual
	By       string    `json:"by,omitempty"`      // สร้างจากเครื่องไหน
}

var (
	mkMu    sync.Mutex
	mkItems []mkBatch
)

func mkPath() string { return filepath.Join(filepath.Dir(cfgPath()), "installers.json") }

func mkLoad() {
	mkMu.Lock()
	defer mkMu.Unlock()
	if mkItems != nil {
		return
	}
	mkItems = []mkBatch{}
	if b, err := os.ReadFile(mkPath()); err == nil {
		json.Unmarshal(b, &mkItems)
	}
}

// ต้องถือ mkMu อยู่ก่อนเรียก
func mkSave() {
	if len(mkItems) > 500 { // เก็บ 500 งานล่าสุดพอ
		mkItems = mkItems[len(mkItems)-500:]
	}
	b, err := json.MarshalIndent(mkItems, "", " ")
	if err != nil {
		return
	}
	os.MkdirAll(filepath.Dir(mkPath()), 0o700)
	os.WriteFile(mkPath(), b, 0o600)
}

func mkID() string {
	var b [6]byte
	rand.Read(b[:])
	return hex.EncodeToString(b[:])
}

// mkStatus: สถานะที่หน้าเว็บแสดง
func mkStatus(b mkBatch) string {
	switch {
	case b.Revoked:
		return "revoked"
	case len(b.Used) > 0 && (b.Quota > 0 && len(b.Used) >= b.Quota):
		return "done"
	case len(b.Used) > 0:
		return "part"
	case !b.FileExp.IsZero() && time.Now().After(b.FileExp):
		return "expired"
	case time.Now().After(b.KeyExp):
		return "expired"
	}
	return "wait"
}

// ---------- สร้าง ----------

type mkReq struct {
	Name     string  `json:"name"`
	Customer string  `json:"cust"`
	Phone    string  `json:"phone"`
	Note     string  `json:"note"`
	KeyHours int     `json:"keyHours"` // อายุกุญแจเป็นชั่วโมง
	Quota    int     `json:"quota"`
	FileDays int     `json:"fileDays"` // ตัวไฟล์หมดอายุในกี่วัน (0 = ไม่หมด)
	Count    int     `json:"count"`    // จำนวนไฟล์
	GroupID  string  `json:"groupId"`
	Prefix   string  `json:"prefix"`
	PwMode   string  `json:"pwMode"` // shared | random | manual
	Pw       string  `json:"pw"`     // ใช้เมื่อ manual
	NoUpd    bool    `json:"noUpd"`
	Scripts  []int64 `json:"scripts"`
}

func mkRandPw() string {
	const al = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 14)
	rand.Read(b)
	for i := range b {
		b[i] = al[int(b[i])%len(al)]
	}
	return string(b)
}

// mkBuild: สร้างไฟล์ติดตั้งตามคำขอ คืนรายการงานที่สร้างได้
func mkBuild(q mkReq) ([]mkBatch, error) {
	if !tsOAuthSet() {
		return nil, fmt.Errorf("ต้องใส่ OAuth client ของ Tailscale ก่อน (ตั้งค่า → สร้างกุญแจ Tailscale ให้อัตโนมัติ)")
	}
	if strings.TrimSpace(q.Name) == "" {
		return nil, fmt.Errorf("ใส่ชื่องานก่อน")
	}
	if q.Count < 1 {
		q.Count = 1
	}
	if q.Count > 20 {
		return nil, fmt.Errorf("สร้างได้ครั้งละไม่เกิน 20 ไฟล์")
	}
	if q.KeyHours < 1 {
		q.KeyHours = 24
	}
	if q.KeyHours > 24*90 {
		return nil, fmt.Errorf("อายุกุญแจยาวได้ไม่เกิน 90 วัน")
	}
	if q.Quota < 0 {
		q.Quota = 0
	}
	cfgMu.Lock()
	sharedPw := cfg.InstPw
	cfgMu.Unlock()
	if q.PwMode == "manual" && utf8.RuneCountInString(strings.TrimSpace(q.Pw)) < 8 {
		return nil, fmt.Errorf("รหัส RustDesk ต้องยาวอย่างน้อย 8 ตัว")
	}
	if q.PwMode == "shared" && utf8.RuneCountInString(sharedPw) < 8 {
		return nil, fmt.Errorf("ยังไม่ได้ตั้งรหัสกลางของ RustDesk (ตั้งค่า → ตัวติดตั้งเครื่องลูก)")
	}
	host, _ := os.Hostname()
	slug := setupSlug(q.Name)
	var fileExp time.Time
	if q.FileDays > 0 {
		fileExp = time.Now().Add(time.Duration(q.FileDays) * 24 * time.Hour)
	}
	// กุญแจใช้ซ้ำได้ก็ต่อเมื่อโควตามากกว่า 1 เครื่องหรือไม่จำกัด
	reusable := q.Quota != 1
	var out []mkBatch
	for i := 0; i < q.Count; i++ {
		pw := sharedPw
		switch q.PwMode {
		case "random":
			pw = mkRandPw()
		case "manual":
			pw = strings.TrimSpace(q.Pw)
		}
		key, keyID, exp, err := tsMintKeyFull(reusable, time.Duration(q.KeyHours)*time.Hour)
		if err != nil {
			if len(out) > 0 {
				return out, fmt.Errorf("สร้างได้ %d ไฟล์แล้วติดปัญหา: %v", len(out), err)
			}
			return nil, err
		}
		b := mkBatch{
			ID: mkID(), Name: strings.TrimSpace(q.Name), Customer: q.Customer, Phone: q.Phone, Note: q.Note,
			KeyID: keyID, Created: time.Now(), KeyExp: exp, FileExp: fileExp, Quota: q.Quota,
			GroupID: q.GroupID, Prefix: q.Prefix, NoUpd: q.NoUpd, Scripts: q.Scripts, PwMode: q.PwMode, By: host,
		}
		name := "RemoteDesk-Setup-" + slug
		if q.Count > 1 {
			name += fmt.Sprintf("-%d", i+1)
		}
		path, err := mkBuildFile(key, pw, name+".exe", b)
		if err != nil {
			tsDeleteKey(keyID) // สร้างไฟล์ไม่ได้ ก็อย่าทิ้งกุญแจลอยไว้
			if len(out) > 0 {
				return out, fmt.Errorf("สร้างได้ %d ไฟล์แล้วติดปัญหา: %v", len(out), err)
			}
			return nil, err
		}
		b.File, b.Dir = filepath.Base(path), filepath.Dir(path)
		out = append(out, b)
	}
	mkMu.Lock()
	mkItems = append(mkItems, out...)
	mkSave()
	mkMu.Unlock()
	return out, nil
}

func mkBuildFile(key, pw, name string, b mkBatch) (string, error) {
	var fx int64
	if !b.FileExp.IsZero() {
		fx = b.FileExp.Unix()
	}
	return buildSetupFull(key, pw, name, b.ID, b.NoUpd, fx)
}

// ---------- เครื่องลูกรายงานเข้ามาครั้งแรก ----------

// mkOnReport: เครื่องลูกที่ลงจากไฟล์ของงานนี้รายงานตัวครั้งแรก
// ตั้งกลุ่ม/ชื่อ/หมายเหตุให้ตามที่สั่งไว้ สั่งสคริปต์ที่เลือกไว้ แล้วเช็กโควตา
func mkOnReport(jobID, ip, hostname string) {
	if jobID == "" || ip == "" {
		return
	}
	mkLoad()
	mkMu.Lock()
	idx := -1
	for i := range mkItems {
		if mkItems[i].ID == jobID {
			idx = i
			break
		}
	}
	if idx < 0 {
		mkMu.Unlock()
		return
	}
	b := mkItems[idx]
	for _, u := range b.Used {
		if u == ip {
			mkMu.Unlock()
			return // รายงานซ้ำ ไม่ต้องทำอะไรอีก
		}
	}
	mkItems[idx].Used = append(mkItems[idx].Used, ip)
	used := len(mkItems[idx].Used)
	mkSave()
	mkMu.Unlock()

	// ป้ายชื่อ/กลุ่ม/หมายเหตุ
	cfgMu.Lock()
	if cfg.Labels == nil {
		cfg.Labels = map[string]label{}
	}
	l := cfg.Labels[ip]
	if b.Prefix != "" && l.Name == "" {
		l.Name = b.Prefix + hostname
	}
	if b.GroupID != "" && l.GroupID == "" {
		l.GroupID = b.GroupID
	}
	if l.Note == "" {
		n := b.Name
		if b.Customer != "" {
			n += " · " + b.Customer
		}
		if b.Phone != "" {
			n += " · " + b.Phone
		}
		if b.Note != "" {
			n += " · " + b.Note
		}
		l.Note = n
	}
	cfg.Labels[ip] = l
	saveCfg()
	cfgMu.Unlock()

	// สคริปต์ที่สั่งไว้ให้รันหลังลงเสร็จ
	for _, sid := range b.Scripts {
		mkRunScript(sid, ip, b.Name)
	}

	// ครบโควตาแล้วเพิกถอนกุญแจทันที
	if b.Quota > 0 && used >= b.Quota && !b.Revoked {
		if err := tsDeleteKey(b.KeyID); err == nil {
			mkMu.Lock()
			for i := range mkItems {
				if mkItems[i].ID == jobID {
					mkItems[i].Revoked = true
				}
			}
			mkSave()
			mkMu.Unlock()
		}
	}
}

// ---------- API ----------

func apiInstallers(w http.ResponseWriter, r *http.Request) {
	mkLoad()
	var b struct {
		Action string `json:"action"`
		ID     string `json:"id"`
		Req    mkReq  `json:"req"`
	}
	if r.Method == "POST" {
		if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&b); err != nil {
			fail(w, "คำขอไม่ถูกต้อง")
			return
		}
	}
	switch b.Action {
	case "create":
		out, err := mkBuild(b.Req)
		if err != nil && len(out) == 0 {
			fail(w, err.Error())
			return
		}
		res := map[string]any{"ok": true, "made": mkView(out)}
		if err != nil {
			res["warn"] = err.Error()
		}
		writeJSON(w, res)
		return
	case "revoke":
		mkMu.Lock()
		var keyID string
		for i := range mkItems {
			if mkItems[i].ID == b.ID {
				keyID = mkItems[i].KeyID
			}
		}
		mkMu.Unlock()
		if keyID == "" {
			fail(w, "ไม่พบไฟล์นี้ หรือไฟล์สร้างจากรุ่นก่อนที่ยังเพิกถอนไม่ได้")
			return
		}
		if err := tsDeleteKey(keyID); err != nil {
			fail(w, err.Error())
			return
		}
		mkMu.Lock()
		for i := range mkItems {
			if mkItems[i].ID == b.ID {
				mkItems[i].Revoked = true
			}
		}
		mkSave()
		mkMu.Unlock()
	case "del":
		mkMu.Lock()
		keep := mkItems[:0]
		for _, it := range mkItems {
			if it.ID == b.ID {
				if it.Dir != "" && it.File != "" {
					os.Remove(filepath.Join(it.Dir, it.File))
				}
				if !it.Revoked && it.KeyID != "" {
					go tsDeleteKey(it.KeyID) // ลบรายการแล้วอย่าทิ้งกุญแจที่ยังใช้ได้
				}
				continue
			}
			keep = append(keep, it)
		}
		mkItems = keep
		mkSave()
		mkMu.Unlock()
	}
	mkMu.Lock()
	list := append([]mkBatch{}, mkItems...)
	mkMu.Unlock()
	sort.SliceStable(list, func(i, j int) bool { return list[i].Created.After(list[j].Created) })
	writeJSON(w, map[string]any{"ok": true, "items": mkView(list)})
}

// mkView: ตัดค่าที่หน้าเว็บไม่ต้องใช้ออก แล้วเติมสถานะ
func mkView(list []mkBatch) []map[string]any {
	out := []map[string]any{}
	for _, b := range list {
		m := map[string]any{
			"id": b.ID, "name": b.Name, "cust": b.Customer, "phone": b.Phone, "note": b.Note,
			"file": b.File, "dir": b.Dir, "created": b.Created, "keyExp": b.KeyExp,
			"quota": b.Quota, "used": len(b.Used), "st": mkStatus(b), "by": b.By,
			"groupId": b.GroupID, "prefix": b.Prefix, "noUpd": b.NoUpd, "scripts": b.Scripts, "pwMode": b.PwMode,
		}
		if !b.FileExp.IsZero() {
			m["fileExp"] = b.FileExp
		}
		out = append(out, m)
	}
	return out
}

// mkRunScript: สั่งสคริปต์ในคลังให้เครื่องที่พึ่งลงเสร็จ โดยใช้ระบบสคริปต์เดิมทั้งหมด
func mkRunScript(libID int64, ip, jobName string) {
	scLoad()
	scMu.Lock()
	var lib *scLib
	for i := range sc.Lib {
		if sc.Lib[i].ID == libID {
			lib = &sc.Lib[i]
			break
		}
	}
	if lib == nil || strings.TrimSpace(lib.Script) == "" {
		scMu.Unlock()
		return
	}
	priv := scPriv()
	if priv == nil {
		scMu.Unlock()
		return
	}
	id := randHex(8)
	now := time.Now()
	eng := scEng(lib.Eng)
	j := &scJob{ID: id, Name: lib.Name + " · " + jobName, Eng: eng, Script: lib.Script, By: hostName(),
		Created: now.UnixMilli(), Exp: now.Add(scLife).Unix(), Targets: map[string]*scRes{}, Sigs: map[string]string{}}
	j.Targets[ip] = &scRes{St: "wait"}
	j.Sigs[ip] = base64.StdEncoding.EncodeToString(ed25519.Sign(priv, scMsg(id, ip, j.Exp, eng, lib.Script)))
	sc.Jobs = append(sc.Jobs, j)
	scSave()
	scMu.Unlock()
	go scPush(id)
}

// apiOpenDir: เปิดโฟลเดอร์ที่เก็บไฟล์ติดตั้ง — เปิดได้เฉพาะโฟลเดอร์ของงานที่โปรแกรมนี้สร้างเอง
func apiOpenDir(w http.ResponseWriter, r *http.Request) {
	var b struct{ ID string }
	readBody(r, &b)
	mkLoad()
	mkMu.Lock()
	dir := ""
	for _, it := range mkItems {
		if it.ID == b.ID {
			dir = it.Dir
		}
	}
	mkMu.Unlock()
	if dir == "" {
		fail(w, "ไม่พบโฟลเดอร์ของไฟล์นี้")
		return
	}
	if runtime.GOOS != "windows" {
		fail(w, "เปิดโฟลเดอร์ได้เฉพาะบน Windows")
		return
	}
	exec.Command("explorer", dir).Start()
	writeJSON(w, map[string]any{"ok": true})
}
