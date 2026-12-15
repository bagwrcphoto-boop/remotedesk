package main

// ประวัติการรีโมท: บันทึกทุกครั้งที่กดเชื่อมต่อ + ประมาณเวลาที่ใช้จากปริมาณข้อมูลผ่าน VPN

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

type histEntry struct {
	ID     int64  `json:"id"`
	At     string `json:"at"` // RFC3339
	Target string `json:"target"`
	Name   string `json:"name,omitempty"`
	Group  string `json:"group,omitempty"`
	Via    string `json:"via"`            // "vpn" = ต่อผ่าน IP ใน VPN, "id" = ต่อด้วย RustDesk ID
	DurSec int    `json:"dur"`            // -1 = วัดไม่ได้, 0 = กำลังวัด
	Done   bool   `json:"done,omitempty"` // วัดเสร็จแล้ว
	Note   string `json:"note,omitempty"` // บันทึกงานซ่อม
}

const histMax = 2000

var (
	histMu   sync.Mutex
	history  []histEntry
	histOK   bool
	tracking atomic.Int32 // จำนวนการวัดเวลาที่ยังทำอยู่ (ให้โปรแกรมทำงานต่อเบื้องหลัง)
)

func histPath() string { return filepath.Join(filepath.Dir(cfgPath()), "history.json") }

// ต้องถือ histMu
func histLoad() {
	if histOK {
		return
	}
	histOK = true
	if b, err := os.ReadFile(histPath()); err == nil {
		json.Unmarshal(b, &history)
	}
	// รายการรุ่นแรกใช้เลขนาโนวินาที ใหญ่เกินกว่า JavaScript เก็บได้แม่น → แปลงเป็นไมโครวินาที
	for i := range history {
		if history[i].ID > 1<<53 {
			history[i].ID /= 1000
		}
	}
}

// ต้องถือ histMu
func histSave() {
	if len(history) > histMax {
		history = history[len(history)-histMax:]
	}
	os.MkdirAll(filepath.Dir(histPath()), 0o700)
	b, _ := json.Marshal(history)
	os.WriteFile(histPath(), b, 0o600)
}

func histUpdate(id int64, f func(*histEntry)) {
	histMu.Lock()
	defer histMu.Unlock()
	histLoad()
	for i := range history {
		if history[i].ID == id {
			f(&history[i])
			histSave()
			return
		}
	}
}

// recordConnect เรียกหลังเปิด RustDesk สำเร็จ — คืนรหัสรายการไว้ผูกบันทึกงานซ่อม
func recordConnect(target string) int64 {
	e := histEntry{ID: time.Now().UnixMicro(), At: time.Now().Format(time.RFC3339), Target: target, Via: "id", DurSec: -1, Done: true}

	var peerKey string
	if st, err := tailscaleStatus(); err == nil {
		for k, p := range st.Peer {
			if ipv4(p.TailscaleIPs) == target || p.HostName == target {
				peerKey = k
				e.Via, e.Name, e.Target = "vpn", p.HostName, ipv4(p.TailscaleIPs)
				break
			}
		}
	}
	cfgMu.Lock()
	if l, ok := cfg.Labels[e.Target]; ok {
		if l.Name != "" {
			e.Name = l.Name
		}
		if i := findGroup(l.GroupID); i >= 0 {
			e.Group = groupPath(i)
		}
	}
	cfgMu.Unlock()

	if peerKey != "" {
		e.DurSec, e.Done = 0, false
	}
	histMu.Lock()
	histLoad()
	history = append(history, e)
	histSave()
	histMu.Unlock()

	if peerKey != "" {
		tracking.Add(1)
		go func() {
			defer tracking.Add(-1)
			d := measureSession(peerKey)
			histUpdate(e.ID, func(h *histEntry) { h.DurSec, h.Done = d, true })
		}()
	}
	return e.ID
}

// ต้องถือ cfgMu — ชื่อกลุ่มเต็ม เช่น "ไซต์อมตะ / อาคาร 2"
func groupPath(i int) string {
	s := cfg.Groups[i].Name
	for p, n := cfg.Groups[i].Parent, 0; p != "" && n < 20; n++ {
		j := findGroup(p)
		if j < 0 {
			break
		}
		s = cfg.Groups[j].Name + " / " + s
		p = cfg.Groups[j].Parent
	}
	return s
}

func peerBytes(key string) (int64, bool) {
	st, err := tailscaleStatus()
	if err != nil {
		return 0, false
	}
	p, ok := st.Peer[key]
	if !ok {
		return 0, false
	}
	return p.TxBytes + p.RxBytes, true
}

// measureSession ประมาณเวลารีโมท: นับว่ายังรีโมทอยู่ตราบที่มีข้อมูลวิ่งไปเครื่องนั้นเกิน 30 KB ต่อ 15 วิ
// จบเมื่อเงียบ 2 รอบติด (30 วิ) · ถ้า 2 นาทีแรกไม่มีข้อมูลเลยถือว่าต่อไม่ติด (0) · สูงสุด 12 ชม.
func measureSession(key string) int {
	const step = 15 * time.Second
	start := time.Now()
	var lastActive time.Time
	prev, ok := peerBytes(key)
	if !ok {
		return -1
	}
	quiet := 0
	for time.Since(start) < 12*time.Hour {
		time.Sleep(step)
		cur, ok := peerBytes(key)
		if !ok {
			break
		}
		if cur-prev > 30*1024 {
			lastActive, quiet = time.Now(), 0
		} else if !lastActive.IsZero() {
			if quiet++; quiet >= 2 {
				break
			}
		} else if time.Since(start) > 2*time.Minute {
			return 0
		}
		prev = cur
	}
	if lastActive.IsZero() {
		return 0
	}
	return int(lastActive.Sub(start).Seconds()) + int(step.Seconds())
}

// GET → รายการ (ใหม่สุดก่อน) · POST {clear:true} → ล้าง
func apiHistory(w http.ResponseWriter, r *http.Request) {
	histMu.Lock()
	defer histMu.Unlock()
	histLoad()
	if r.Method == http.MethodPost {
		var b struct {
			Clear bool
			ID    int64
			Note  *string
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		switch {
		case b.Clear:
			history = nil
			histSave()
		case b.ID != 0 && b.Note != nil:
			if len([]rune(*b.Note)) > 2000 {
				fail(w, "บันทึกยาวเกิน 2000 ตัวอักษร")
				return
			}
			found := false
			for i := range history {
				if history[i].ID == b.ID {
					history[i].Note, found = strings.TrimSpace(*b.Note), true
				}
			}
			if !found {
				fail(w, "ไม่พบรายการนี้แล้ว")
				return
			}
			histSave()
		default:
			fail(w, "bad request")
			return
		}
	}
	out := make([]histEntry, len(history))
	copy(out, history)
	sort.Slice(out, func(i, j int) bool { return out[i].ID > out[j].ID })
	writeJSON(w, out)
}
