package main

// สร้างไฟล์ติดตั้งจากมือถือ (ผ่านหน้ามือถือเดิม — อยู่ใน VPN และมีรหัสในลิงก์อยู่แล้ว)
// แล้วได้ลิงก์ดาวน์โหลดใช้ครั้งเดียวบนลิงก์สาธารณะ ไว้ส่งต่อให้ลูกค้าทางไลน์

import (
	"crypto/subtle"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const mkTicketLife = 15 * time.Minute

type mkTicket struct {
	Path string
	Name string
	Exp  time.Time
	Used bool
}

var (
	mkTkMu sync.Mutex
	mkTks  = map[string]*mkTicket{}
)

func mkNewTicket(dir, file string) string {
	t := randHex(24)
	mkTkMu.Lock()
	for k, v := range mkTks { // เก็บกวาดใบที่หมดอายุไปแล้ว
		if time.Now().After(v.Exp) {
			delete(mkTks, k)
		}
	}
	mkTks[t] = &mkTicket{Path: filepath.Join(dir, file), Name: file, Exp: time.Now().Add(mkTicketLife)}
	mkTkMu.Unlock()
	return t
}

// mkGrab: ลิงก์ดาวน์โหลดใช้ครั้งเดียว อยู่บนลิงก์สาธารณะ (Funnel) ไว้ส่งให้ลูกค้า
func mkGrab(w http.ResponseWriter, r *http.Request) {
	t := r.URL.Query().Get("t")
	mkTkMu.Lock()
	tk := mkTks[t]
	ok := tk != nil && !tk.Used && time.Now().Before(tk.Exp)
	if ok {
		tk.Used = true // ใช้ได้ครั้งเดียว กันลิงก์หลุดแล้วโหลดซ้ำ
	}
	mkTkMu.Unlock()
	if !ok {
		http.Error(w, "ลิงก์นี้ใช้ไปแล้วหรือหมดอายุ — ขอลิงก์ใหม่จากช่าง", http.StatusGone)
		return
	}
	f, err := os.Open(tk.Path)
	if err != nil {
		http.Error(w, "ไม่พบไฟล์", http.StatusNotFound)
		return
	}
	defer f.Close()
	st, _ := f.Stat()
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Disposition", `attachment; filename="`+mkASCIIName(tk.Name)+`"; filename*=UTF-8''`+urlEscapeName(tk.Name))
	w.Header().Set("Cache-Control", "no-store")
	if st != nil {
		w.Header().Set("Content-Length", itoa64(st.Size()))
	}
	io.Copy(w, f)
}

// mobileMk: หน้ามือถือสั่งสร้างไฟล์ (ต้องมีรหัสในลิงก์เหมือน /m/data)
func mobileMk(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	key, on := cfg.MobileKey, cfg.MobileOn
	cfgMu.Unlock()
	got := r.Header.Get("X-Key")
	if !on || len(key) < 32 || subtle.ConstantTimeCompare([]byte(got), []byte(key)) != 1 {
		time.Sleep(500 * time.Millisecond)
		http.Error(w, "forbidden", 403)
		return
	}
	if r.Method != "POST" {
		mobileMkInfo(w)
		return
	}
	var q mkReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<18)).Decode(&q); err != nil {
		http.Error(w, "คำขอไม่ถูกต้อง", 400)
		return
	}
	q.Count = 1 // จากมือถือสร้างทีละไฟล์
	out, err := mkBuild(q)
	if err != nil || len(out) == 0 {
		msg := "สร้างไม่สำเร็จ"
		if err != nil {
			msg = err.Error()
		}
		writeJSON(w, map[string]any{"ok": false, "error": msg})
		return
	}
	b := out[0]
	res := map[string]any{"ok": true, "file": b.File, "keyExp": b.KeyExp, "quota": b.Quota, "name": b.Name}
	if base := pairBase(); base != "" {
		res["url"] = base + "/g?t=" + mkNewTicket(b.Dir, b.File)
		res["mins"] = int(mkTicketLife / time.Minute)
	} else {
		res["note"] = "ลิงก์สาธารณะยังไม่เปิด — ไฟล์อยู่ในโฟลเดอร์ของเครื่องช่างแล้ว เปิดลิงก์ดาวน์โหลดได้ที่ ตั้งค่า → ลิงก์ดาวน์โหลดเครื่องลูก"
	}
	writeJSON(w, res)
}

// mobileMkInfo: ข้อมูลที่หน้ามือถือต้องใช้ตอนเปิดฟอร์ม (กลุ่ม + คลังสคริปต์ + ว่าพร้อมสร้างไหม)
func mobileMkInfo(w http.ResponseWriter) {
	cfgMu.Lock()
	groups := append([]group{}, cfg.Groups...)
	hasPw := len(cfg.InstPw) >= 8
	cfgMu.Unlock()
	scLoad()
	scMu.Lock()
	type lib struct {
		ID   int64  `json:"id"`
		Name string `json:"name"`
	}
	libs := []lib{}
	for _, l := range sc.Lib {
		libs = append(libs, lib{l.ID, l.Name})
	}
	scMu.Unlock()
	host, _ := os.Hostname()
	writeJSON(w, map[string]any{"ok": true, "groups": groups, "scripts": libs,
		"ready": tsOAuthSet() && hasPw, "oauth": tsOAuthSet(), "pw": hasPw, "by": host})
}

func mkASCIIName(s string) string {
	var b strings.Builder
	for _, r := range s {
		if r < 128 && r != '"' && r != '\\' {
			b.WriteRune(r)
		} else {
			b.WriteByte('_')
		}
	}
	return b.String()
}

func urlEscapeName(s string) string {
	const hex = "0123456789ABCDEF"
	var b strings.Builder
	for _, c := range []byte(s) {
		if (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '-' || c == '.' || c == '_' {
			b.WriteByte(c)
		} else {
			b.WriteByte('%')
			b.WriteByte(hex[c>>4])
			b.WriteByte(hex[c&15])
		}
	}
	return b.String()
}

func itoa64(n int64) string {
	if n == 0 {
		return "0"
	}
	var d [20]byte
	i := len(d)
	for n > 0 {
		i--
		d[i] = byte('0' + n%10)
		n /= 10
	}
	return string(d[i:])
}

// pairBase: ที่อยู่ลิงก์สาธารณะของเครื่องนี้ (ว่าง = ยังไม่ได้เปิดลิงก์)
func pairBase() string {
	pairMu.Lock()
	defer pairMu.Unlock()
	if !pairOn() {
		return ""
	}
	return strings.TrimSuffix(pairURL, "/")
}
