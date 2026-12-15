package main

// สำรอง / ย้ายค่าตั้ง: กลุ่ม ชื่อเครื่อง โน้ต และรายการเครื่องที่เฝ้าแจ้งเตือน
// ไม่รวม key / รหัสผ่าน / LINE token (กันไฟล์สำรองหลุดแล้วคนอื่นเอาไปใช้)

import (
	"encoding/json"
	"io"
	"net/http"
	"time"
)

type backupFile struct {
	App      string           `json:"app"`
	Version  int              `json:"version"`
	Exported string           `json:"exported"`
	Groups   []group          `json:"groups"`
	Labels   map[string]label `json:"labels"`
	Watch    map[string]bool  `json:"watch"`
}

func apiBackup(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if r.Method != http.MethodPost {
		writeJSON(w, backupFile{"RemoteDesk", 1, time.Now().Format(time.RFC3339), cfg.Groups, cfg.Labels, cfg.Watch})
		return
	}
	var b backupFile
	if json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&b) != nil || b.App != "RemoteDesk" || b.Version != 1 {
		fail(w, "ไฟล์นี้ไม่ใช่ไฟล์สำรองของ RemoteDesk")
		return
	}
	if msg := checkBackup(&b); msg != "" {
		fail(w, "ไฟล์สำรองไม่ถูกต้อง: "+msg)
		return
	}
	old := cfg
	cfg.Groups, cfg.Labels, cfg.Watch = b.Groups, b.Labels, b.Watch
	for id := range cfg.Groups { // กันวนซ้อนกันเอง
		if p := cfg.Groups[id].Parent; p != "" && isDescendant(p, cfg.Groups[id].ID) {
			cfg = old
			fail(w, "ไฟล์สำรองไม่ถูกต้อง: กลุ่มซ้อนวนกันเอง")
			return
		}
	}
	saveCfg()
	writeJSON(w, map[string]any{"ok": true, "groups": len(cfg.Groups), "labels": len(cfg.Labels)})
}

func checkBackup(b *backupFile) string {
	if len(b.Groups) > 1000 || len(b.Labels) > 5000 || len(b.Watch) > 5000 {
		return "ข้อมูลมากเกินไป"
	}
	ids := map[string]bool{}
	for _, g := range b.Groups {
		if g.ID == "" || len(g.ID) > 40 || ids[g.ID] {
			return "รหัสกลุ่มซ้ำหรือว่าง"
		}
		if g.Name == "" || len([]rune(g.Name)) > 60 {
			return "ชื่อกลุ่มว่างหรือยาวเกิน"
		}
		if g.Color != "" && !colorRe.MatchString(g.Color) {
			return "สีกลุ่มไม่ถูกต้อง"
		}
		if len([]rune(g.Address)) > 300 || len([]rune(g.Contact)) > 100 || len([]rune(g.Phone)) > 40 {
			return "ข้อมูลกลุ่มยาวเกิน"
		}
		ids[g.ID] = true
	}
	for _, g := range b.Groups {
		if g.Parent != "" && !ids[g.Parent] {
			return "กลุ่มแม่หายไป"
		}
	}
	for ip, l := range b.Labels {
		if !peerRe.MatchString(ip) || len([]rune(l.Name)) > 60 || len([]rune(l.Note)) > 2000 {
			return "ชื่อเครื่องหรือโน้ตไม่ถูกต้อง"
		}
		if l.GroupID != "" && !ids[l.GroupID] {
			return "เครื่องอ้างถึงกลุ่มที่ไม่มี"
		}
	}
	for ip := range b.Watch {
		if !peerRe.MatchString(ip) {
			return "รายการแจ้งเตือนไม่ถูกต้อง"
		}
	}
	return ""
}
