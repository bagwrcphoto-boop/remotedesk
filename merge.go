package main

// รวมเครื่องซ้ำ: ลง Tailscale ใหม่แล้วได้ IP ใหม่ → ถือเป็นเครื่องเดิม
// เงื่อนไข: ชื่อเครื่องตรงกัน + IP เก่าออฟไลน์ + เลขซีเรียลไม่ขัดกัน (ถ้ามีทั้งคู่)
// ย้ายชื่อเล่น/กลุ่ม/โน้ตไป IP ใหม่ · ประวัติ/งานซ่อมของ IP เก่าแสดงรวม · แยกออกได้

import (
	"net/http"
	"strings"
	"time"
)

type mergeRec struct {
	To string `json:"to,omitempty"` // IP ปัจจุบันที่รวมเข้า
	No bool   `json:"no,omitempty"` // ผู้ใช้กดแยกออก — ไม่รวมอัตโนมัติอีก
	At string `json:"at,omitempty"`
}

type mPeer struct {
	Name, IP, LastSeen string
	Online             bool
}

func seenT(p mPeer) time.Time {
	if p.Online {
		return time.Now()
	}
	t, _ := time.Parse(time.RFC3339, p.LastSeen)
	return t
}

// autoMerge คืน old→current ของรอบนี้ (รวมของที่บันทึกไว้แล้ว) · ต้องไม่ถือ cfgMu
func autoMerge(list []mPeer) map[string]string {
	invMu.Lock()
	inv := invLoad()
	invMu.Unlock()
	serial := func(ip string) string {
		if r, ok := inv[ip]; ok {
			if s, ok := r["serial"].(string); ok {
				s = strings.ToUpper(strings.TrimSpace(s))
				if s != "" && s != "DEFAULT STRING" && s != "TO BE FILLED BY O.E.M." && s != "SYSTEM SERIAL NUMBER" && s != "0" {
					return s
				}
			}
		}
		return ""
	}
	macs := func(ip string) map[string]bool {
		out := map[string]bool{}
		if r, ok := inv[ip]; ok {
			var add func(v any)
			add = func(v any) {
				switch x := v.(type) {
				case string:
					m := strings.ToUpper(strings.NewReplacer(":", "", "-", "").Replace(strings.TrimSpace(x)))
					if len(m) == 12 && m != "000000000000" {
						out[m] = true
					}
				case []any:
					for _, y := range x {
						add(y)
					}
				}
			}
			add(r["mac"])
		}
		return out
	}
	// เครื่องเดียวกันจริงต้องมีหลักฐานฮาร์ดแวร์: SN ตรงกัน หรือ (ไม่มี SN) MAC การ์ดแลนตรงกันอย่างน้อย 1 ตัว
	// ชื่อเครื่องตรงกันอย่างเดียวไม่พอ เพราะเครื่องที่โคลน OS มาจะชื่อซ้ำกัน
	same := func(a, b string) bool {
		if sa, sb := serial(a), serial(b); sa != "" && sb != "" {
			return sa == sb
		}
		ma, mb := macs(a), macs(b)
		for m := range ma {
			if mb[m] {
				return true
			}
		}
		return false
	}
	by := map[string][]mPeer{}
	for _, p := range list {
		if p.Name != "" && p.IP != "" {
			k := strings.ToLower(p.Name)
			by[k] = append(by[k], p)
		}
	}
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if cfg.Merged == nil {
		cfg.Merged = map[string]mergeRec{}
	}
	if cfg.Labels == nil {
		cfg.Labels = map[string]label{}
	}
	changed := false
	// ตรวจของที่รวมไว้แล้ว (รวมตามกติกาเก่า) ถ้าพิสูจน์ไม่ได้ว่าเครื่องเดียวกัน → แยกคืน
	for old, m := range cfg.Merged {
		if m.To != "" && !same(old, m.To) {
			delete(cfg.Merged, old)
			changed = true
		}
	}
	for _, g := range by {
		if len(g) < 2 {
			continue
		}
		cur := g[0]
		for _, p := range g[1:] {
			if seenT(p).After(seenT(cur)) {
				cur = p
			}
		}
		if m := cfg.Merged[cur.IP]; m.To != "" { // เคยเป็นของเก่า แต่กลับมาใช้ → ยกเลิกการรวม
			delete(cfg.Merged, cur.IP)
			changed = true
		}
		for _, p := range g {
			if p.IP == cur.IP || p.Online || cfg.Merged[p.IP].No {
				continue
			}
			if !same(p.IP, cur.IP) {
				continue
			}
			if cfg.Merged[p.IP].To != cur.IP {
				cfg.Merged[p.IP] = mergeRec{To: cur.IP, At: time.Now().Format(time.RFC3339)}
				changed = true
			}
		}
	}
	// ชี้ต่อกันเป็นทอด (A→B, B→C) ให้ชี้ไปตัวสุดท้าย
	for k, m := range cfg.Merged {
		to, n := m.To, 0
		for to != "" && n < 10 {
			nx := cfg.Merged[to].To
			if nx == "" {
				break
			}
			to, n = nx, n+1
		}
		if to != m.To {
			m.To = to
			cfg.Merged[k] = m
			changed = true
		}
	}
	// ย้ายชื่อเล่น/กลุ่ม/โน้ต ไปเครื่องปัจจุบัน ถ้าเครื่องปัจจุบันยังไม่มี
	for old, m := range cfg.Merged {
		if m.To == "" {
			continue
		}
		ol, ok := cfg.Labels[old]
		if !ok {
			continue
		}
		nl := cfg.Labels[m.To]
		if nl.Name == "" && ol.Name != "" {
			nl.Name, changed = ol.Name, true
		}
		if nl.GroupID == "" && ol.GroupID != "" {
			nl.GroupID, changed = ol.GroupID, true
		}
		if nl.Note == "" && ol.Note != "" {
			nl.Note, changed = ol.Note, true
		}
		if nl != cfg.Labels[m.To] {
			cfg.Labels[m.To] = nl
		}
	}
	if changed {
		saveCfg()
	}
	out := map[string]string{}
	for k, m := range cfg.Merged {
		if m.To != "" {
			out[k] = m.To
		}
	}
	return out
}

// POST /api/merge {ip, split:true} → แยก IP เก่าออกจากเครื่องที่รวมไว้
func apiMerge(w http.ResponseWriter, r *http.Request) {
	var b struct {
		IP    string
		Split bool
	}
	if readBody(r, &b) != nil || !adminIPRe.MatchString(b.IP) || !b.Split {
		fail(w, "bad request")
		return
	}
	cfgMu.Lock()
	if cfg.Merged == nil {
		cfg.Merged = map[string]mergeRec{}
	}
	cfg.Merged[b.IP] = mergeRec{No: true, At: time.Now().Format(time.RFC3339)}
	saveCfg()
	cfgMu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}
