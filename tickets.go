package main

// ใบงาน: รวมทุกช่องทาง (โทร, ปุ่มแจ้งปัญหาบนเครื่องลูกค้า, ปุ่มแก้เอง, ป้ายเตือน) ไว้ที่เดียว

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

type tlog struct {
	At   string `json:"at"`
	Text string `json:"text"`
	By   string `json:"by,omitempty"` // claude | ai | (ว่าง = ช่าง)
}

type ticket struct {
	ID       string         `json:"id"` // T-0001
	Seq      int            `json:"seq"`
	Created  string         `json:"created"`
	Updated  string         `json:"updated"`
	Source   string         `json:"source"` // phone | help | fix | alert
	IP       string         `json:"ip,omitempty"`
	Host     string         `json:"host,omitempty"`
	Title    string         `json:"title"`
	Text     string         `json:"text,omitempty"`
	Contact  string         `json:"contact,omitempty"`
	Status   string         `json:"status"` // new | doing | wait | done
	Diag     map[string]any `json:"diag,omitempty"`
	Shot     bool           `json:"shot,omitempty"`
	Sessions []int64        `json:"sessions,omitempty"`
	Log      []tlog         `json:"log,omitempty"`
	ReqID    string         `json:"reqId,omitempty"`
	AI       *aiResult      `json:"ai,omitempty"`
	Claude   string         `json:"claude,omitempty"` // เวลาที่ส่งให้ Claude แก้
}

var (
	tkMu       sync.Mutex
	tickets    []*ticket
	tkLoaded   bool
	tkStatusOK = map[string]bool{"new": true, "doing": true, "wait": true, "done": true}
	tkIDRe     = regexp.MustCompile(`^T-\d{4,6}$`)
	tkNameRe   = regexp.MustCompile(`^rdticket-.*\.json$`)
)

func tkDir() string  { return filepath.Join(filepath.Dir(cfgPath()), "tickets") }
func tkPath() string { return filepath.Join(filepath.Dir(cfgPath()), "tickets.json") }

// ต้องถือ tkMu
func tkLoad() {
	if tkLoaded {
		return
	}
	tkLoaded = true
	if b, err := os.ReadFile(tkPath()); err == nil {
		json.Unmarshal(b, &tickets)
	}
}

// ต้องถือ tkMu
func tkSave() {
	b, _ := json.Marshal(tickets)
	os.MkdirAll(filepath.Dir(tkPath()), 0o700)
	os.WriteFile(tkPath(), b, 0o600)
}

// ต้องถือ tkMu
func tkNew(t *ticket) *ticket {
	tkLoad()
	seq := 0
	for _, x := range tickets {
		if x.Seq > seq {
			seq = x.Seq
		}
	}
	now := time.Now().Format(time.RFC3339)
	t.Seq, t.ID, t.Created, t.Updated = seq+1, fmt.Sprintf("T-%04d", seq+1), now, now
	if t.Status == "" {
		t.Status = "new"
	}
	tickets = append(tickets, t)
	return t
}

func tkFind(id string) *ticket {
	for _, t := range tickets {
		if t.ID == id {
			return t
		}
	}
	return nil
}

func firstLine(s string, n int) string {
	s = strings.TrimSpace(strings.SplitN(strings.TrimSpace(s), "\n", 2)[0])
	if r := []rune(s); len(r) > n {
		return string(r[:n]) + "…"
	}
	return s
}

// ingestTicket รับไฟล์ rdticket-*.json จากเครื่องลูกค้า (แจ้งปัญหา / ผลการกดแก้เอง)
func ingestTicket(b []byte) {
	var r struct {
		Kind, ID, Host, Tsip, Text, Action, Title, Msg, Shot string
		OK                                                   bool
		Diag                                                 map[string]any
	}
	if json.Unmarshal(b, &r) != nil || !reqIDRe.MatchString(r.ID) || !adminIPRe.MatchString(r.Tsip) {
		return
	}
	tkMu.Lock()
	defer tkMu.Unlock()
	tkLoad()
	for _, t := range tickets { // ส่งซ้ำ (ลองส่งใหม่) ไม่สร้างซ้ำ
		if t.ReqID == r.ID {
			return
		}
	}
	host := []rune(r.Host)
	if len(host) > 64 {
		host = host[:64]
	}
	switch r.Kind {
	case "help":
		text := []rune(r.Text)
		if len(text) > 2000 {
			text = text[:2000]
		}
		t := tkNew(&ticket{Source: "help", IP: r.Tsip, Host: string(host), Title: firstLine(string(text), 70), Text: string(text), Diag: r.Diag, ReqID: r.ID})
		if t.Title == "" {
			t.Title = "แจ้งปัญหา (ไม่ได้ระบุอาการ)"
		}
		defer aiAuto(t.ID)
		if r.Shot != "" {
			if png, err := base64.StdEncoding.DecodeString(r.Shot); err == nil && len(png) < 3<<20 && strings.HasPrefix(string(png), "\x89PNG") {
				os.MkdirAll(tkDir(), 0o700)
				if os.WriteFile(filepath.Join(tkDir(), t.ID+".png"), png, 0o600) == nil {
					t.Shot = true
				}
			}
		}
	case "fix":
		if _, ok := fixActions[r.Action]; !ok {
			return
		}
		msg := firstLine(r.Msg, 200)
		st, res := "done", "ได้ผล"
		if !r.OK {
			st, res = "new", "ไม่สำเร็จ"
		}
		tkNew(&ticket{Source: "fix", IP: r.Tsip, Host: string(host), Title: "ลูกค้ากดแก้เอง: " + fixActions[r.Action].Title + " (" + res + ")", Text: msg, Status: st, ReqID: r.ID})
	default:
		return
	}
	tkSave()
}

// GET → รายการ · POST {create} | {id,status} | {id,note} | {id,link}
func apiTickets(w http.ResponseWriter, r *http.Request) {
	tkMu.Lock()
	defer tkMu.Unlock()
	tkLoad()
	if r.Method == http.MethodPost {
		var b struct {
			Create *struct{ IP, Title, Text, Contact, Source string }
			ID     string
			Status string
			Note   *string
			By     string
			Link   int64
			Claude bool
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		now := time.Now().Format(time.RFC3339)
		var res *ticket
		switch {
		case b.Create != nil:
			c := b.Create
			title := firstLine(c.Title, 120)
			if title == "" {
				fail(w, "ใส่เรื่องสั้น ๆ ก่อน")
				return
			}
			if c.IP != "" && !peerRe.MatchString(c.IP) {
				fail(w, "bad request")
				return
			}
			src := map[string]string{"phone": "phone", "alert": "alert", "line": "line"}[c.Source]
			if src == "" {
				src = "phone"
			}
			text := []rune(c.Text)
			if len(text) > 4000 {
				text = text[:4000]
			}
			res = tkNew(&ticket{Source: src, IP: c.IP, Title: title, Text: string(text), Contact: firstLine(c.Contact, 120)})
		case tkIDRe.MatchString(b.ID):
			t := tkFind(b.ID)
			if t == nil {
				fail(w, "ไม่พบใบงานนี้")
				return
			}
			if b.Status != "" {
				if !tkStatusOK[b.Status] {
					fail(w, "bad request")
					return
				}
				t.Status = b.Status
			}
			if b.Note != nil {
				n := []rune(strings.TrimSpace(*b.Note))
				if len(n) == 0 || len(n) > 2000 {
					fail(w, "บันทึกว่างหรือยาวเกิน")
					return
				}
				by := map[string]string{"claude": "claude"}[b.By]
				t.Log = append(t.Log, tlog{now, string(n), by})
			}
			if b.Claude {
				t.Claude = now
				if t.Status == "new" {
					t.Status = "doing"
				}
				t.Log = append(t.Log, tlog{now, "ส่งให้ Claude แก้", "claude"})
			}
			if b.Link != 0 {
				t.Sessions = append(t.Sessions, b.Link)
				if t.Status == "new" {
					t.Status = "doing"
				}
			}
			t.Updated, res = now, t
		default:
			fail(w, "bad request")
			return
		}
		tkSave()
		writeJSON(w, res)
		return
	}
	out := append([]*ticket{}, tickets...)
	sort.Slice(out, func(i, j int) bool { return out[i].Seq > out[j].Seq })
	if len(out) > 500 {
		out = out[:500]
	}
	writeJSON(w, out)
}

func apiTicketShot(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	if !tkIDRe.MatchString(id) {
		http.NotFound(w, r)
		return
	}
	b, err := os.ReadFile(filepath.Join(tkDir(), id+".png"))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "image/png")
	w.Write(b)
}

// invDiff: เทียบรายการโปรแกรมกับครั้งก่อน เก็บความเปลี่ยนแปลงไว้ 7 วัน
func invDiff(prev, cur invRecord) {
	list := func(r invRecord) map[string]bool {
		m := map[string]bool{}
		if a, ok := r["apps"].([]any); ok {
			for _, x := range a {
				if s, ok := x.(string); ok {
					m[s] = true
				}
			}
		}
		return m
	}
	devDiff(prev, cur)
	if prev == nil {
		return
	}
	// ฮาร์ดแวร์เปลี่ยน (RAM, ดิสก์, รุ่น, SN) → เก็บเป็นประวัติให้ช่างเห็น
	hwKeys := []struct{ k, lab string }{{"ramGB", "RAM (GB)"}, {"diskGB", "Disk C: (GB)"}, {"model", "Model"}, {"serial", "SN"}, {"cpu", "CPU"}}
	var hw []any
	if h, ok := prev["hwlog"].([]any); ok {
		hw = h
	}
	for _, x := range hwKeys {
		a, b := fmt.Sprint(prev[x.k]), fmt.Sprint(cur[x.k])
		if prev[x.k] != nil && cur[x.k] != nil && a != b && a != "" && b != "" {
			hw = append(hw, map[string]any{"at": time.Now().Format(time.RFC3339), "what": x.lab, "from": a, "to": b})
		}
	}
	if len(hw) > 30 {
		hw = hw[len(hw)-30:]
	}
	if len(hw) > 0 {
		cur["hwlog"] = hw
	}
	pa, ca := list(prev), list(cur)
	if len(pa) == 0 || len(ca) == 0 {
		for _, k := range []string{"chg", "applog"} {
			if c, ok := prev[k]; ok {
				cur[k] = c
			}
		}
		return
	}
	var add, rem []string
	for k := range ca {
		if !pa[k] {
			add = append(add, k)
		}
	}
	for k := range pa {
		if !ca[k] {
			rem = append(rem, k)
		}
	}
	sort.Strings(add)
	sort.Strings(rem)
	var alog []any
	if l, ok := prev["applog"].([]any); ok {
		alog = l
	}
	if len(add)+len(rem) > 0 {
		c := map[string]any{"at": time.Now().Format(time.RFC3339), "added": add, "removed": rem}
		cur["chg"] = c
		alog = append(alog, c)
		if len(alog) > 30 {
			alog = alog[len(alog)-30:]
		}
	}
	if len(alog) > 0 {
		cur["applog"] = alog
	}
	if len(add)+len(rem) > 0 {
	} else if c, ok := prev["chg"].(map[string]any); ok {
		if at, _ := c["at"].(string); at != "" {
			if t, err := time.Parse(time.RFC3339, at); err == nil && time.Since(t) < 7*24*time.Hour {
				cur["chg"] = c
			}
		}
	}
}
