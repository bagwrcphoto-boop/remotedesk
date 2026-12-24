package main

// รันสคริปต์บนเครื่องลูก (เครื่องของบริษัทผู้ดูแล)
// - เครื่องผู้ดูแลสร้างงาน + ลงลายเซ็น Ed25519 ต่อเครื่องเป้าหมาย
// - เครื่องลูกมาดึงงานเอง (ทุก 1 นาที ผ่าน VPN พอร์ต 47803) ตรวจลายเซ็นกับกุญแจที่จำไว้ แล้วรันด้วยสิทธิ์ SYSTEM
// - ผลลัพธ์ส่งกลับเครื่องผู้ดูแลที่สั่ง · ทุกคำสั่งเก็บประวัติไว้ (ใคร/อะไร/เครื่องไหน/ผล)

import (
	"bytes"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type scLib struct {
	ID     int64  `json:"id"`
	Name   string `json:"name"`
	Eng    string `json:"eng"` // ps | cmd
	Script string `json:"script"`
}

type scRes struct {
	St    string `json:"st"` // wait | run | ok | fail | exp
	Code  int    `json:"code,omitempty"`
	Out   string `json:"out,omitempty"`
	Note  string `json:"note,omitempty"` // เหตุผลที่ยิงคำสั่งไม่ถึง
	Trunc bool   `json:"trunc,omitempty"`
	At    int64  `json:"at,omitempty"`
}

type scJob struct {
	ID      string            `json:"id"`
	Name    string            `json:"name"`
	Eng     string            `json:"eng"`
	Script  string            `json:"script"`
	By      string            `json:"by"` // ชื่อเครื่องผู้ดูแลที่สั่ง
	Created int64             `json:"created"`
	Exp     int64             `json:"exp"`
	Targets map[string]*scRes `json:"targets"` // key = IP VPN
	Sigs    map[string]string `json:"sigs"`
	Noted   bool              `json:"noted,omitempty"` // แจ้งเตือนตอนจบไปแล้ว
}

type scStore struct {
	Key  string   `json:"key"` // seed Ed25519 (base64) ของเครื่องผู้ดูแลนี้
	Lib  []scLib  `json:"lib"`
	Jobs []*scJob `json:"jobs"`
}

var (
	scMu   sync.Mutex
	sc     scStore
	scOK   bool
	scLife = 24 * time.Hour // งานที่เครื่องปิดอยู่ รอได้ 1 วัน
)

func scPath() string { return filepath.Join(filepath.Dir(cfgPath()), "scripts.json") }

func scLoad() {
	if scOK {
		return
	}
	scOK = true
	if b, err := os.ReadFile(scPath()); err == nil {
		json.Unmarshal(b, &sc)
	}
	if sc.Key == "" {
		seed := make([]byte, ed25519.SeedSize)
		rand.Read(seed)
		sc.Key = base64.StdEncoding.EncodeToString(seed)
		scSave()
	}
}

func scSave() {
	if len(sc.Jobs) > 300 { // เก็บประวัติล่าสุด 300 งาน
		sc.Jobs = sc.Jobs[len(sc.Jobs)-300:]
	}
	b, _ := json.Marshal(sc)
	os.MkdirAll(filepath.Dir(scPath()), 0o700)
	os.WriteFile(scPath(), b, 0o600)
}

func scPriv() ed25519.PrivateKey {
	seed, _ := base64.StdEncoding.DecodeString(sc.Key)
	if len(seed) != ed25519.SeedSize {
		return nil
	}
	return ed25519.NewKeyFromSeed(seed)
}

var scEngOK = map[string]bool{"ps": true, "cmd": true}

func scEng(e string) string {
	if scEngOK[e] {
		return e
	}
	return "ps"
}

// ข้อความที่ลงลายเซ็น: ผูกกับรหัสงาน เครื่องเป้าหมาย เวลาหมดอายุ ชนิดสคริปต์ และเนื้อสคริปต์
func scMsg(id, ip string, exp int64, eng, script string) []byte {
	h := sha256.Sum256([]byte(script))
	return []byte("rdjob2|" + id + "|" + ip + "|" + strconv.FormatInt(exp, 10) + "|" + scEng(eng) + "|" + hex.EncodeToString(h[:]))
}

// /api/scripts (ผู้ดูแล ต้อง Login root)
// GET → {lib, jobs} · POST {save:{id,name,script}} | {del:id} | {run:{name,script,targets:[ip]}} | {cancel:jobId}
func apiScripts(w http.ResponseWriter, r *http.Request) {
	scMu.Lock()
	defer scMu.Unlock()
	scLoad()
	if r.Method == http.MethodPost {
		var b struct {
			Save   *scLib
			Del    int64
			Cancel string
			Retry  string
			Run    *struct {
				Name, Eng, Script string
				Targets           []string
			}
		}
		if json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&b) != nil {
			fail(w, "ข้อมูลไม่ถูกต้องหรือสคริปต์ยาวเกินไป (เกิน 1 MB)")
			return
		}
		switch {
		case b.Save != nil:
			s := *b.Save
			s.Name, s.Script, s.Eng = strings.TrimSpace(s.Name), strings.TrimSpace(s.Script), scEng(s.Eng)
			if s.Name == "" || s.Script == "" || len([]rune(s.Name)) > 80 {
				fail(w, "ใส่ชื่อและสคริปต์ให้ครบ")
				return
			}
			if len(s.Script) > 1<<20 {
				fail(w, "สคริปต์ยาวเกินไป (เกิน 1 MB)")
				return
			}
			found := false
			for i := range sc.Lib {
				if sc.Lib[i].ID == s.ID && s.ID != 0 {
					sc.Lib[i], found = s, true
				}
			}
			if !found {
				s.ID = time.Now().UnixMicro()
				sc.Lib = append(sc.Lib, s)
			}
		case b.Del != 0:
			out := sc.Lib[:0]
			for _, x := range sc.Lib {
				if x.ID != b.Del {
					out = append(out, x)
				}
			}
			sc.Lib = out
		case b.Retry != "":
			for _, j := range sc.Jobs {
				if j.ID == b.Retry {
					for _, t := range j.Targets {
						if t.St == "wait" || t.St == "run" {
							t.St, t.Note = "wait", ""
						}
					}
					defer func(id string) { go scPush(id) }(b.Retry)
				}
			}
		case b.Cancel != "":
			for _, j := range sc.Jobs {
				if j.ID == b.Cancel {
					for ip, t := range j.Targets {
						if t.St == "wait" || t.St == "run" {
							t.St, t.Out, t.Note = "exp", "ยกเลิกแล้ว", ""
							delete(j.Sigs, ip)
						}
					}
				}
			}
		case b.Run != nil:
			script := strings.TrimSpace(b.Run.Script)
			if script == "" {
				fail(w, "ใส่สคริปต์ก่อน")
				return
			}
			if len(script) > 1<<20 {
				fail(w, "สคริปต์ยาวเกินไป (เกิน 1 MB)")
				return
			}
			priv := scPriv()
			if priv == nil {
				fail(w, "กุญแจลงลายเซ็นเสีย")
				return
			}
			id := randHex(8)
			now := time.Now()
			eng := scEng(b.Run.Eng)
			j := &scJob{ID: id, Name: strings.TrimSpace(b.Run.Name), Eng: eng, Script: script, By: hostName(), Created: now.UnixMilli(), Exp: now.Add(scLife).Unix(), Targets: map[string]*scRes{}, Sigs: map[string]string{}}
			for _, ip := range b.Run.Targets {
				if !adminIPRe.MatchString(ip) || j.Targets[ip] != nil {
					continue
				}
				j.Targets[ip] = &scRes{St: "wait"}
				j.Sigs[ip] = base64.StdEncoding.EncodeToString(ed25519.Sign(priv, scMsg(id, ip, j.Exp, eng, script)))
			}
			if len(j.Targets) == 0 {
				fail(w, "เลือกเครื่องก่อน")
				return
			}
			sc.Jobs = append(sc.Jobs, j)
			defer func(id string) { go scPush(id) }(id)
		default:
			fail(w, "bad request")
			return
		}
		scSave()
	}
	scExpire()
	jobs := make([]map[string]any, 0, len(sc.Jobs))
	for i := len(sc.Jobs) - 1; i >= 0; i-- {
		j := sc.Jobs[i]
		jobs = append(jobs, map[string]any{"id": j.ID, "name": j.Name, "eng": scEng(j.Eng), "script": j.Script, "by": j.By, "created": j.Created, "exp": j.Exp, "targets": j.Targets})
	}
	writeJSON(w, map[string]any{"lib": sc.Lib, "jobs": jobs})
}

func scExpire() {
	now := time.Now().Unix()
	for _, j := range sc.Jobs {
		if now <= j.Exp {
			continue
		}
		for ip, t := range j.Targets {
			if t.St == "wait" || t.St == "run" {
				t.St, t.Out = "exp", "เครื่องไม่ได้มารับงานภายใน 24 ชม."
				delete(j.Sigs, ip)
			}
		}
	}
}

// ---------- ฝั่งเครื่องผู้ดูแล: ให้เครื่องลูกมารับงาน / ส่งผล (พอร์ตซิงก์ 47803 ผ่าน VPN) ----------

func scPeer(r *http.Request) string {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	if !adminIPRe.MatchString(host) || !invPeerIP(host) {
		return ""
	}
	return host
}

// GET /jobs → {pub, jobs:[{id,script,exp,sig}]} เฉพาะงานของเครื่องที่ถาม (ดูจาก IP ผู้ส่งจริง)
func scJobsHandler(w http.ResponseWriter, r *http.Request) {
	ip := scPeer(r)
	if ip == "" || r.Method != http.MethodGet {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	scMu.Lock()
	defer scMu.Unlock()
	scLoad()
	scExpire()
	priv := scPriv()
	if priv == nil {
		http.Error(w, "no key", http.StatusServiceUnavailable)
		return
	}
	if r.URL.Query().Get("pub") == "1" { // ขอกุญแจอย่างเดียว ห้ามเปลี่ยนสถานะงาน
		writeJSON(w, map[string]any{"pub": base64.StdEncoding.EncodeToString(priv.Public().(ed25519.PublicKey)), "ip": ip})
		return
	}
	out := []map[string]any{}
	changed := false
	for _, j := range sc.Jobs {
		t := j.Targets[ip]
		if t == nil || (t.St != "wait" && t.St != "run") {
			continue
		}
		if t.St == "wait" {
			t.St, changed = "run", true
		}
		out = append(out, map[string]any{"id": j.ID, "eng": scEng(j.Eng), "script": j.Script, "exp": j.Exp, "sig": j.Sigs[ip]})
	}
	if changed {
		scSave()
	}
	writeJSON(w, map[string]any{"pub": base64.StdEncoding.EncodeToString(priv.Public().(ed25519.PublicKey)), "ip": ip, "jobs": out})
}

// POST /jobres {id, ok, code, out}
func scResHandler(w http.ResponseWriter, r *http.Request) {
	ip := scPeer(r)
	if ip == "" || r.Method != http.MethodPost {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	var b struct {
		ID   string
		OK   bool
		Code int
		Out  string
	}
	if json.NewDecoder(io.LimitReader(r.Body, 256<<10)).Decode(&b) != nil {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	trunc := false
	if len(b.Out) > 64<<10 {
		b.Out = b.Out[len(b.Out)-64<<10:]
		trunc = true
	}
	scMu.Lock()
	defer scMu.Unlock()
	scLoad()
	for _, j := range sc.Jobs {
		if j.ID != b.ID {
			continue
		}
		if t := j.Targets[ip]; t != nil && (t.St == "wait" || t.St == "run") {
			t.St, t.Code, t.Out, t.Trunc, t.At = "fail", b.Code, b.Out, trunc, time.Now().UnixMilli()
			if b.OK {
				t.St = "ok"
			}
			delete(j.Sigs, ip)
			scNoteDone(j)
			scSave()
		}
	}
	writeJSON(w, map[string]bool{"ok": true})
}

// ---------- ฝั่งเครื่องลูก (งานเบื้องหลัง SYSTEM ทุก 1 นาที) ----------

func agentAdmins() []string {
	var c struct{ Admin string }
	b, _ := os.ReadFile(filepath.Join(invDir, "agent.json"))
	json.Unmarshal(b, &c)
	var out []string
	for _, a := range strings.Split(c.Admin, ",") {
		if a = strings.TrimSpace(a); adminIPRe.MatchString(a) {
			out = append(out, a)
		}
	}
	return out
}

// กุญแจสาธารณะของเครื่องผู้ดูแลแต่ละเครื่อง: จำครั้งแรกที่เห็น (ผ่าน VPN จาก IP ผู้ดูแลที่ตั้งไว้ตอนติดตั้ง) แล้วไม่เปลี่ยนอีก
func agentRunJobs() {
	admins := agentAdmins()
	if len(admins) == 0 {
		return
	}
	keysPath := filepath.Join(invDir, "script-keys.json")
	keys := map[string]string{}
	if b, err := os.ReadFile(keysPath); err == nil {
		json.Unmarshal(b, &keys)
	}
	now := time.Now().Unix()
	cl := &http.Client{Timeout: 20 * time.Second}
	for _, a := range admins {
		res, err := cl.Get("http://" + net.JoinHostPort(a, syncPort) + "/jobs")
		if err != nil {
			continue
		}
		var jr struct {
			Pub  string
			IP   string
			Jobs []struct {
				ID, Eng, Script, Sig string
				Exp                  int64
			}
		}
		ok := res.StatusCode == 200 && json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(&jr) == nil
		res.Body.Close()
		if !ok {
			continue
		}
		if keys[a] == "" {
			if pb, err := base64.StdEncoding.DecodeString(jr.Pub); err == nil && len(pb) == ed25519.PublicKeySize {
				keys[a] = jr.Pub
				b, _ := json.Marshal(keys)
				os.WriteFile(keysPath, b, 0o600)
			}
		}
		pub, _ := base64.StdEncoding.DecodeString(keys[a])
		if len(pub) != ed25519.PublicKeySize || !adminIPRe.MatchString(jr.IP) {
			continue
		}
		for _, j := range jr.Jobs {
			if j.Exp < now || !reqIDRe.MatchString(j.ID) {
				continue
			}
			sig, _ := base64.StdEncoding.DecodeString(j.Sig)
			if !ed25519.Verify(ed25519.PublicKey(pub), scMsg(j.ID, jr.IP, j.Exp, j.Eng, j.Script), sig) {
				if agentMarkDone(j.ID, j.Exp) {
					agentPostRes(cl, a, j.ID, false, -1, "ลายเซ็นไม่ถูกต้อง — ไม่รัน")
				}
				continue
			}
			if !agentMarkDone(j.ID, j.Exp) {
				continue
			}
			pushBusy.Lock()
			out, code := agentRunScript(j.Eng, j.ID, j.Script)
			pushBusy.Unlock()
			agentPostRes(cl, a, j.ID, code == 0, code, out)
		}
	}
}

func agentRunScript(eng, id, script string) (string, int) {
	// เขียนไฟล์ในโฟลเดอร์ที่เฉพาะ SYSTEM/Administrators แก้ได้ แล้วรันจากโฟลเดอร์นั้น
	dir := jobDir()
	// ทำบรรทัดให้เป็น CRLF ล้วน และปิดท้ายด้วยบรรทัดว่าง (สคริปต์ .bat หลายตัวต้องการแบบนี้)
	norm := strings.ReplaceAll(strings.ReplaceAll(script, "\r\n", "\n"), "\r", "\n")
	crlf := strings.ReplaceAll(norm, "\n", "\r\n") + "\r\n\r\n"
	var f string
	var cmd []string
	if scEng(eng) == "cmd" {
		// ไม่เติมบรรทัดใดๆ ไว้หัวไฟล์ เพราะสคริปต์บางตัวตรวจไฟล์ตัวเอง
		f = filepath.Join(dir, "job-"+id+".cmd")
		if err := os.WriteFile(f, []byte(crlf), 0o600); err != nil {
			return "เขียนไฟล์สคริปต์ไม่ได้: " + err.Error(), 1
		}
		cmd = []string{"cmd", "/c", f}
	} else {
		f = filepath.Join(dir, "job-"+id+".ps1")
		head := "\ufeff[Console]::OutputEncoding=[Text.Encoding]::UTF8\r\n$ProgressPreference='SilentlyContinue'\r\n"
		if err := os.WriteFile(f, []byte(head+crlf), 0o600); err != nil {
			return "เขียนไฟล์สคริปต์ไม่ได้: " + err.Error(), 1
		}
		cmd = []string{"powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", f}
	}
	defer os.Remove(f)
	out, err := runIn(dir, 45*time.Minute, cmd[0], cmd[1:]...)
	out = psClean(out)
	code := 0
	if err != nil {
		code = 1
		if ee, ok := err.(interface{ ExitCode() int }); ok && ee.ExitCode() > 0 {
			code = ee.ExitCode()
		}
		if out == "" {
			out = err.Error()
		}
	}
	return out, code
}

func agentPostRes(cl *http.Client, admin, id string, ok bool, code int, out string) {
	if len(out) > 200<<10 {
		out = out[len(out)-200<<10:]
	}
	b, _ := json.Marshal(map[string]any{"id": id, "ok": ok, "code": code, "out": out})
	if res, err := cl.Post("http://"+net.JoinHostPort(admin, syncPort)+"/jobres", "application/json", strings.NewReader(string(b))); err == nil {
		res.Body.Close()
	}
}

// ---------- ยิงคำสั่งตรงไปที่เครื่องลูกทันที (ผ่าน VPN) ----------
// เครื่องลูกเปิดพอร์ต 47804 บน IP ของ Tailscale เท่านั้น รับเฉพาะ IP ของเครื่องผู้ดูแลที่ตั้งไว้
// และตรวจลายเซ็น Ed25519 ก่อนรันทุกครั้ง · ถ้ายิงไม่ถึง (เครื่องปิด) งานจะรอให้เครื่องมาดึงเองเหมือนเดิม

const agentPort = "47804"

// ฝั่งผู้ดูแล: ยิงงานไปทุกเครื่องเป้าหมายที่เปิดอยู่
func scPush(id string) {
	scMu.Lock()
	var j *scJob
	for _, x := range sc.Jobs {
		if x.ID == id {
			j = x
		}
	}
	if j == nil {
		scMu.Unlock()
		return
	}
	type tgt struct{ ip, sig string }
	var list []tgt
	for ip, r := range j.Targets {
		if r.St == "wait" {
			list = append(list, tgt{ip, j.Sigs[ip]})
		}
	}
	eng, script, exp := scEng(j.Eng), j.Script, j.Exp
	scMu.Unlock()
	me := myVPNIP()
	// รู้ก่อนว่าเครื่องปลายทางลงโปรแกรมไว้ไหม และเปิดอยู่ไหม จะได้บอกเหตุผลที่ถูกต้อง
	invMu.Lock()
	invAll := invLoad()
	invMu.Unlock()
	online := map[string]bool{}
	if st, err := tailscaleStatus(); err == nil {
		for _, n := range st.Peer {
			if ip := ipv4(n.TailscaleIPs); ip != "" {
				online[ip] = n.Online
			}
		}
	}

	var wg sync.WaitGroup
	for _, x := range list {
		wg.Add(1)
		go func(ip, sig string) {
			defer wg.Done()
			if ip == me { // เครื่องนี้เอง: รันเลย
				scRunLocal(id, ip)
				return
			}
			if invAll[ip] == nil { // ไม่เคยส่งข้อมูลเข้ามาเลย = ยังไม่ได้ลงโปรแกรม
				scMu.Lock()
				if t := j.Targets[ip]; t != nil && t.St == "wait" {
					t.St, t.Note = "fail", "ยังไม่ได้ลงโปรแกรม RemoteDesk บนเครื่องนี้ — รันตัวติดตั้งที่เครื่องนั้นก่อน"
				}
				scMu.Unlock()
				return
			}
			b, _ := json.Marshal(map[string]any{"id": id, "eng": eng, "script": script, "exp": exp, "sig": sig})
			cl := &http.Client{Timeout: 12 * time.Second}
			ok, why, answered := false, "", false
			for _, port := range []string{agentPort, syncPort} { // เครื่องลูก แล้วค่อยเครื่องผู้ดูแลอีกเครื่อง
				res, err := cl.Post("http://"+net.JoinHostPort(ip, port)+"/push", "application/json", bytes.NewReader(b))
				if err != nil {
					why = pushWhy(port, 0, err)
					continue
				}
				answered = true
				ok = res.StatusCode == 200 || res.StatusCode == 202
				code := res.StatusCode
				res.Body.Close()
				if ok {
					break
				}
				why = pushWhy(port, code, nil)
			}
			scMu.Lock()
			if t := j.Targets[ip]; t != nil && t.St == "wait" {
				switch {
				case ok:
					t.St, t.Note = "run", ""
				case answered:
					// ตัวรับคำสั่งมีอยู่ แต่ปฏิเสธงานนี้ — บอกเหตุผลที่มันตอบมา
					t.St, t.Note = "fail", why
				case !online[ip]:
					// เครื่องปิดอยู่จริง ๆ — รอไว้ เดี๋ยวเปิดแล้วค่อยยิงใหม่
					t.Note = "เครื่องปิดอยู่ · จะยิงให้เองเมื่อเปิด (ภายใน 24 ชม.)"
				default:
					// เครื่องเปิดอยู่แต่ไม่รับการเชื่อมต่อ = ไม่มีตัวรับคำสั่งบนเครื่องนั้น
					t.St, t.Note = "fail", "เครื่องนี้เปิดอยู่แต่ยังไม่มีตัวรับคำสั่ง — รันตัวติดตั้ง "+agentMinVer+" ขึ้นไปที่เครื่องนั้นอีกหนึ่งครั้ง"
				}
			}
			scMu.Unlock()
		}(x.ip, x.sig)
	}
	wg.Wait()
	scMu.Lock()
	scNoteDone(j) // เครื่องที่ยิงไม่ติดก็นับว่าได้ผลแล้ว จะได้สรุปได้เลย
	scSave()
	scMu.Unlock()
}

// อธิบายสาเหตุที่ยิงคำสั่งไม่ถึง (ไว้โชว์ในประวัติ)
// agentMinVer เวอร์ชันแรกที่ตัวติดตั้งตั้งตัวรับคำสั่งให้เครื่องลูกจริง
const agentMinVer = "1.43.0"

func pushWhy(port string, code int, err error) string {
	switch {
	case err != nil && strings.Contains(err.Error(), "refused"):
		return "ยิงคำสั่งไม่ถึง: เครื่องปลายทางไม่ได้เปิดรับคำสั่ง (ยังเป็นเวอร์ชันเก่า หรือยังไม่ได้ลงไคลเอนต์ใหม่)"
	case err != nil && (strings.Contains(err.Error(), "timeout") || strings.Contains(err.Error(), "deadline")):
		return "ยิงคำสั่งไม่ถึง: เครื่องปลายทางไม่ตอบ (ไฟร์วอลล์บล็อก หรือ VPN ไม่ถึง)"
	case err != nil:
		return "ยิงคำสั่งไม่ถึง: " + err.Error()
	case code == 404:
		return "เครื่องปลายทางเป็นเวอร์ชันเก่า ยังไม่รองรับการรับคำสั่งตรง — อัปเดตเครื่องนั้นก่อน"
	case code == 403:
		return "เครื่องปลายทางปฏิเสธ: ไม่รู้จักเครื่องนี้ว่าเป็นผู้ดูแล หรือกุญแจลายเซ็นไม่ตรง"
	case code != 0:
		return fmt.Sprintf("เครื่องปลายทางตอบ HTTP %d (พอร์ต %s)", code, port)
	}
	return ""
}

// ฝั่งเครื่องลูก: ตัวรับคำสั่ง
func agentOwnIP() string {
	out, err := ts(10*time.Second, "ip", "-4")
	if err != nil {
		return ""
	}
	ip := strings.TrimSpace(strings.Split(strings.TrimSpace(out), "\n")[0])
	if adminIPRe.MatchString(ip) {
		return ip
	}
	return ""
}

var pushBusy sync.Mutex

func agentPush(w http.ResponseWriter, r *http.Request, myIP string) {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	admins := agentAdmins()
	okAdmin := false
	for _, a := range admins {
		if a == host {
			okAdmin = true
		}
	}
	if !okAdmin || r.Method != http.MethodPost {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	var b struct {
		ID, Eng, Script, Sig string
		Exp                  int64
	}
	if json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&b) != nil || !reqIDRe.MatchString(b.ID) {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	pub := agentKeyOf(host)
	sig, _ := base64.StdEncoding.DecodeString(b.Sig)
	if len(pub) != ed25519.PublicKeySize || b.Exp < time.Now().Unix() ||
		!ed25519.Verify(ed25519.PublicKey(pub), scMsg(b.ID, myIP, b.Exp, b.Eng, b.Script), sig) {
		http.Error(w, "bad signature", http.StatusForbidden)
		return
	}
	if !agentMarkDone(b.ID, b.Exp) { // รันไปแล้ว
		w.WriteHeader(http.StatusOK)
		return
	}
	w.WriteHeader(http.StatusAccepted)
	go func() {
		pushBusy.Lock() // รันทีละงาน
		defer pushBusy.Unlock()
		out, code := agentRunScript(b.Eng, b.ID, b.Script)
		agentPostRes(&http.Client{Timeout: 30 * time.Second}, host, b.ID, code == 0, code, out)
	}()
}

// กุญแจสาธารณะของเครื่องผู้ดูแล: จำไว้ครั้งแรก ถ้ายังไม่มีให้ไปขอผ่าน /jobs
func agentKeyOf(admin string) []byte {
	kp := filepath.Join(invDir, "script-keys.json")
	keys := map[string]string{}
	if b, err := os.ReadFile(kp); err == nil {
		json.Unmarshal(b, &keys)
	}
	if keys[admin] == "" {
		cl := &http.Client{Timeout: 15 * time.Second}
		if res, err := cl.Get("http://" + net.JoinHostPort(admin, syncPort) + "/jobs?pub=1"); err == nil {
			var jr struct{ Pub string }
			if res.StatusCode == 200 {
				json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&jr)
			}
			res.Body.Close()
			if pb, err := base64.StdEncoding.DecodeString(jr.Pub); err == nil && len(pb) == ed25519.PublicKeySize {
				keys[admin] = jr.Pub
				b, _ := json.Marshal(keys)
				os.WriteFile(kp, b, 0o600)
			}
		}
	}
	pub, _ := base64.StdEncoding.DecodeString(keys[admin])
	return pub
}

// จองรหัสงานกันรันซ้ำ: true = ยังไม่เคยรัน
func agentMarkDone(id string, exp int64) bool {
	doneMu.Lock()
	defer doneMu.Unlock()
	p := filepath.Join(invDir, "script-done.json")
	done := map[string]int64{}
	if b, err := os.ReadFile(p); err == nil {
		json.Unmarshal(b, &done)
	}
	if _, seen := done[id]; seen {
		return false
	}
	now := time.Now().Unix()
	for k, v := range done {
		if v < now {
			delete(done, k)
		}
	}
	done[id] = exp
	b, _ := json.Marshal(done)
	os.WriteFile(p, b, 0o600)
	return true
}

var doneMu sync.Mutex

// โหมดประจำการบนเครื่องลูก: เปิดพอร์ตรับคำสั่ง + ทำงานรอบ 1 นาทีเหมือนเดิม
func agentServe() {
	if runtime.GOOS != "windows" {
		return
	}
	go func() {
		for {
			agentMain()
			time.Sleep(60 * time.Second)
		}
	}()
	var ln net.Listener
	addr := ""
	for {
		want := ""
		if ip := agentOwnIP(); ip != "" {
			want = net.JoinHostPort(ip, agentPort)
		}
		if want != addr {
			if ln != nil {
				ln.Close()
				ln, addr = nil, ""
			}
			if want != "" {
				if l, err := net.Listen("tcp", want); err == nil {
					ln, addr = l, want
					myIP, _, _ := net.SplitHostPort(want)
					mux := http.NewServeMux()
					mux.HandleFunc("/push", func(w http.ResponseWriter, r *http.Request) { agentPush(w, r, myIP) })
					go (&http.Server{Handler: mux, ReadTimeout: 60 * time.Second, WriteTimeout: 30 * time.Second}).Serve(l)
				}
			}
		}
		time.Sleep(30 * time.Second)
	}
}

// ---------- เครื่องผู้ดูแลก็รับคำสั่งได้ (ไม่มีเอเจนต์เครื่องลูก) ----------

// โฟลเดอร์เขียนไฟล์สคริปต์ชั่วคราว: เครื่องลูกใช้ ProgramData · เครื่องผู้ดูแลใช้โฟลเดอร์ตั้งค่า
func jobDir() string {
	if err := os.MkdirAll(invDir, 0o755); err == nil {
		if f, err := os.CreateTemp(invDir, "wtest"); err == nil {
			f.Close()
			os.Remove(f.Name())
			return invDir
		}
	}
	d := filepath.Join(filepath.Dir(cfgPath()), "jobs")
	os.MkdirAll(d, 0o700)
	return d
}

// รันงานบนเครื่องนี้เอง แล้วบันทึกผลลงประวัติโดยตรง
func scRunLocal(id, ip string) {
	scMu.Lock()
	var j *scJob
	for _, x := range sc.Jobs {
		if x.ID == id {
			j = x
		}
	}
	if j == nil || j.Targets[ip] == nil || j.Targets[ip].St != "wait" {
		scMu.Unlock()
		return
	}
	j.Targets[ip].St = "run"
	eng, script := scEng(j.Eng), j.Script
	scSave()
	scMu.Unlock()

	out, code := agentRunScript(eng, id, script)
	if len(out) > 64<<10 {
		out = out[len(out)-64<<10:]
	}
	scMu.Lock()
	if t := j.Targets[ip]; t != nil {
		t.Code, t.Out, t.At = code, out, time.Now().UnixMilli()
		t.St = "fail"
		if code == 0 {
			t.St = "ok"
		}
		delete(j.Sigs, ip)
		scNoteDone(j)
		scSave()
	}
	scMu.Unlock()
}

// กุญแจสาธารณะของเครื่องผู้ดูแลอีกเครื่อง (จำไว้ครั้งแรกที่เห็น)
func adminKeyOf(peer string) []byte {
	kp := filepath.Join(filepath.Dir(cfgPath()), "script-peerkeys.json")
	keys := map[string]string{}
	if b, err := os.ReadFile(kp); err == nil {
		json.Unmarshal(b, &keys)
	}
	if keys[peer] == "" {
		cl := &http.Client{Timeout: 15 * time.Second}
		if res, err := cl.Get("http://" + net.JoinHostPort(peer, syncPort) + "/jobs?pub=1"); err == nil {
			var jr struct{ Pub string }
			if res.StatusCode == 200 {
				json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&jr)
			}
			res.Body.Close()
			if pb, err := base64.StdEncoding.DecodeString(jr.Pub); err == nil && len(pb) == ed25519.PublicKeySize {
				keys[peer] = jr.Pub
				b, _ := json.Marshal(keys)
				os.WriteFile(kp, b, 0o600)
			}
		}
	}
	pub, _ := base64.StdEncoding.DecodeString(keys[peer])
	return pub
}

var adminDone sync.Map // id -> true (กันรันซ้ำในรอบอายุโปรแกรม)

// POST /push จากเครื่องผู้ดูแลอีกเครื่อง: ตรวจลายเซ็นแล้วรันบนเครื่องนี้
func adminPush(w http.ResponseWriter, r *http.Request) {
	from := scPeer(r)
	my := myVPNIP()
	if from == "" || my == "" || r.Method != http.MethodPost {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	var b struct {
		ID, Eng, Script, Sig string
		Exp                  int64
	}
	if json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&b) != nil || !reqIDRe.MatchString(b.ID) {
		http.Error(w, "bad request", http.StatusBadRequest)
		return
	}
	pub := adminKeyOf(from)
	sig, _ := base64.StdEncoding.DecodeString(b.Sig)
	if len(pub) != ed25519.PublicKeySize || b.Exp < time.Now().Unix() ||
		!ed25519.Verify(ed25519.PublicKey(pub), scMsg(b.ID, my, b.Exp, b.Eng, b.Script), sig) {
		http.Error(w, "bad signature", http.StatusForbidden)
		return
	}
	if _, dup := adminDone.LoadOrStore(b.ID, true); dup {
		w.WriteHeader(http.StatusOK)
		return
	}
	w.WriteHeader(http.StatusAccepted)
	go func() {
		pushBusy.Lock()
		defer pushBusy.Unlock()
		out, code := agentRunScript(b.Eng, b.ID, b.Script)
		agentPostRes(&http.Client{Timeout: 30 * time.Second}, from, b.ID, code == 0, code, out)
	}()
}

// scNoteDone แจ้งเตือนครั้งเดียวเมื่อทุกเครื่องในงานได้ผลแล้ว (เรียกขณะถือ scMu)
func scNoteDone(j *scJob) {
	if j.Noted || len(j.Targets) == 0 {
		return
	}
	ok, bad := 0, []string{}
	for ip, t := range j.Targets {
		switch t.St {
		case "wait", "run":
			return // ยังไม่ครบ
		case "ok":
			ok++
		default:
			bad = append(bad, ip)
		}
	}
	j.Noted = true
	sort.Strings(bad)
	msg := fmt.Sprintf("✅ <b>สคริปต์เสร็จ</b> · %s\nสำเร็จ %d", esc(j.Name), ok)
	if len(bad) > 0 {
		msg = fmt.Sprintf("⚠️ <b>สคริปต์เสร็จ</b> · %s\nสำเร็จ %d · ล้มเหลว %d", esc(j.Name), ok, len(bad))
		if len(bad) > 6 {
			msg += "\n" + strings.Join(bad[:6], ", ") + fmt.Sprintf(" และอีก %d", len(bad)-6)
		} else {
			msg += "\n" + strings.Join(bad, ", ")
		}
	}
	go notify("sys.script", msg)
}
