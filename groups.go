package main

// กลุ่มแบบโฟลเดอร์ (ไซต์งาน) — ซ้อนกลุ่มย่อยได้

import (
	"net/http"
	"regexp"
	"sort"
	"strings"
)

type group struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Parent  string `json:"parent,omitempty"`
	Color   string `json:"color,omitempty"`
	Address string `json:"address,omitempty"`
	Contact string `json:"contact,omitempty"`
	Phone   string `json:"phone,omitempty"`
	Order   int    `json:"order"`
}

var colorRe = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

// ต้องถือ cfgMu อยู่แล้วตอนเรียก (ยกเว้นตอนโหลด)
func findGroup(id string) int {
	for i, g := range cfg.Groups {
		if g.ID == id {
			return i
		}
	}
	return -1
}

// isDescendant: a อยู่ใต้ b หรือเป็น b เอง
func isDescendant(a, b string) bool {
	for seen := 0; a != "" && seen < 100; seen++ {
		if a == b {
			return true
		}
		i := findGroup(a)
		if i < 0 {
			return false
		}
		a = cfg.Groups[i].Parent
	}
	return false
}

// migrateGroups แปลงกลุ่มแบบแท็กเดิม (ชื่อ) เป็นกลุ่มโฟลเดอร์
func migrateGroups() bool {
	changed := false
	byName := map[string]string{}
	for _, g := range cfg.Groups {
		if g.Parent == "" {
			byName[g.Name] = g.ID
		}
	}
	for ip, l := range cfg.Labels {
		if l.Group == "" {
			continue
		}
		id, ok := byName[l.Group]
		if !ok {
			id = randHex(6)
			cfg.Groups = append(cfg.Groups, group{ID: id, Name: l.Group, Order: len(cfg.Groups)})
			byName[l.Group] = id
		}
		l.GroupID, l.Group = id, ""
		cfg.Labels[ip] = l
		changed = true
	}
	return changed
}

func clipS(v string, n int) string {
	v = strings.TrimSpace(v)
	if rs := []rune(v); len(rs) > n {
		v = string(rs[:n])
	}
	return v
}

// /api/groups  GET = รายการ, POST {group} = เพิ่ม/แก้, POST {delete:id} = ลบ (เครื่องและกลุ่มย่อยย้ายขึ้นไปกลุ่มแม่)
func apiGroups(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if r.Method == http.MethodPost {
		var b struct {
			Group  *group
			Delete string
			Move   *struct {
				ID     string
				Parent string
				Before string // วางไว้หน้ากลุ่มนี้ — ว่าง = ต่อท้าย
			}
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		if m := b.Move; m != nil {
			i := findGroup(m.ID)
			if i < 0 {
				fail(w, "ไม่พบกลุ่ม")
				return
			}
			if m.Parent != "" && findGroup(m.Parent) < 0 {
				fail(w, "ไม่พบกลุ่มปลายทาง")
				return
			}
			if m.Parent != "" && isDescendant(m.Parent, m.ID) {
				fail(w, "ย้ายกลุ่มไปไว้ใต้ตัวเองไม่ได้")
				return
			}
			cfg.Groups[i].Parent = m.Parent
			reorderIn(m.Parent, m.ID, m.Before)
			saveCfg()
			writeJSON(w, map[string]any{"ok": true, "groups": nonNilGroups()})
			return
		}
		if b.Delete != "" {
			i := findGroup(b.Delete)
			if i < 0 {
				fail(w, "ไม่พบกลุ่ม")
				return
			}
			parent := cfg.Groups[i].Parent
			for j := range cfg.Groups {
				if cfg.Groups[j].Parent == b.Delete {
					cfg.Groups[j].Parent = parent
				}
			}
			for ip, l := range cfg.Labels {
				if l.GroupID == b.Delete {
					l.GroupID = parent
					cfg.Labels[ip] = l
				}
			}
			cfg.Groups = append(cfg.Groups[:i], cfg.Groups[i+1:]...)
			saveCfg()
		} else if g := b.Group; g != nil {
			g.Name = clipS(g.Name, 40)
			if g.Name == "" {
				fail(w, "ตั้งชื่อกลุ่มก่อน")
				return
			}
			g.Address, g.Contact, g.Phone = clipS(g.Address, 200), clipS(g.Contact, 60), clipS(g.Phone, 30)
			if !colorRe.MatchString(g.Color) {
				g.Color = ""
			}
			if g.Parent != "" && findGroup(g.Parent) < 0 {
				g.Parent = ""
			}
			if g.ID != "" && g.Parent != "" && isDescendant(g.Parent, g.ID) {
				fail(w, "ย้ายกลุ่มไปไว้ใต้ตัวเองไม่ได้")
				return
			}
			if i := findGroup(g.ID); g.ID != "" && i >= 0 {
				g.Order = cfg.Groups[i].Order
				cfg.Groups[i] = *g
			} else {
				g.ID = randHex(6)
				g.Order = len(cfg.Groups)
				cfg.Groups = append(cfg.Groups, *g)
			}
			saveCfg()
			writeJSON(w, map[string]any{"ok": true, "id": g.ID, "groups": nonNilGroups()})
			return
		}
	}
	writeJSON(w, map[string]any{"ok": true, "groups": nonNilGroups()})
}

// reorderIn เรียงลำดับกลุ่มลูกของ parent ใหม่ โดยเอา id ไปวางไว้หน้า before (ว่าง = ต่อท้าย)
func reorderIn(parent, id, before string) {
	var sib []int // ตำแหน่งใน cfg.Groups ของลูกทั้งหมด เรียงตามลำดับปัจจุบัน
	for i := range cfg.Groups {
		if cfg.Groups[i].Parent == parent {
			sib = append(sib, i)
		}
	}
	sort.SliceStable(sib, func(a, b int) bool {
		ga, gb := cfg.Groups[sib[a]], cfg.Groups[sib[b]]
		if ga.Order != gb.Order {
			return ga.Order < gb.Order
		}
		return ga.Name < gb.Name
	})
	ord := make([]string, 0, len(sib))
	for _, i := range sib {
		if cfg.Groups[i].ID != id {
			ord = append(ord, cfg.Groups[i].ID)
		}
	}
	at := len(ord)
	if before != "" {
		for k, v := range ord {
			if v == before {
				at = k
				break
			}
		}
	}
	ord = append(ord[:at], append([]string{id}, ord[at:]...)...)
	for k, v := range ord {
		if i := findGroup(v); i >= 0 {
			cfg.Groups[i].Order = k
		}
	}
}

func nonNilGroups() []group {
	if cfg.Groups == nil {
		return []group{}
	}
	return cfg.Groups
}

// /api/assign {ip, groupId} — ย้ายเครื่องเข้ากลุ่ม (ลากวาง)
func apiAssign(w http.ResponseWriter, r *http.Request) {
	var b struct{ IP, GroupID string }
	if readBody(r, &b) != nil || !peerRe.MatchString(b.IP) {
		fail(w, "bad request")
		return
	}
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if b.GroupID != "" && findGroup(b.GroupID) < 0 {
		fail(w, "ไม่พบกลุ่ม")
		return
	}
	if cfg.Labels == nil {
		cfg.Labels = map[string]label{}
	}
	l := cfg.Labels[b.IP]
	l.GroupID, l.Group = b.GroupID, ""
	if l.Name == "" && l.GroupID == "" && l.Note == "" {
		delete(cfg.Labels, b.IP)
	} else {
		cfg.Labels[b.IP] = l
	}
	saveCfg()
	writeJSON(w, cfg.Labels)
}
