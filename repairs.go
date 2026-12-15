package main

// ประวัติซ่อมที่บันทึกเอง (งานหน้างาน / รับเครื่องมาร้าน / งานอื่นที่ไม่ได้รีโมท)

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

type repair struct {
	ID     int64  `json:"id"`
	IP     string `json:"ip"`
	At     string `json:"at"`
	Where  string `json:"where"` // remote | site | shop
	Kind   string `json:"kind"`  // sw | part | app | virus | net | other
	Text   string `json:"text"`
	Part   string `json:"part,omitempty"`
	Ticket string `json:"ticket,omitempty"`
	By     string `json:"by,omitempty"` // claude = Claude แก้
}

var (
	rpMu     sync.Mutex
	repairs  []repair
	rpLoaded bool
	rpWhere  = map[string]bool{"remote": true, "site": true, "shop": true}
	rpKind   = map[string]bool{"sw": true, "part": true, "app": true, "virus": true, "net": true, "other": true}
)

func rpPath() string { return filepath.Join(filepath.Dir(cfgPath()), "repairs.json") }

func rpLoad() {
	if rpLoaded {
		return
	}
	rpLoaded = true
	if b, err := os.ReadFile(rpPath()); err == nil {
		json.Unmarshal(b, &repairs)
	}
}

func rpSave() {
	b, _ := json.Marshal(repairs)
	os.MkdirAll(filepath.Dir(rpPath()), 0o700)
	os.WriteFile(rpPath(), b, 0o600)
}

// GET ?ip= → รายการของเครื่องนั้น (ไม่ใส่ = ทั้งหมด) · POST {create:{…}} | {delete:id}
func apiRepairs(w http.ResponseWriter, r *http.Request) {
	rpMu.Lock()
	defer rpMu.Unlock()
	rpLoad()
	if r.Method == http.MethodPost {
		var b struct {
			Create *repair
			Delete int64
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		switch {
		case b.Create != nil:
			c := *b.Create
			c.Text = strings.TrimSpace(c.Text)
			if !peerRe.MatchString(c.IP) || !rpWhere[c.Where] || !rpKind[c.Kind] || c.Text == "" || len([]rune(c.Text)) > 2000 || len([]rune(c.Part)) > 200 {
				fail(w, "กรอกให้ครบ: ซ่อมอะไรไป")
				return
			}
			if c.Ticket != "" && !tkIDRe.MatchString(c.Ticket) {
				c.Ticket = ""
			}
			if at, err := time.Parse(time.RFC3339, c.At); err == nil {
				c.At = at.Local().Format(time.RFC3339)
			} else {
				c.At = time.Now().Format(time.RFC3339)
			}
			c.ID, c.Part = time.Now().UnixMicro(), strings.TrimSpace(c.Part)
			if c.By != "claude" {
				c.By = ""
			}
			repairs = append(repairs, c)
			if c.Ticket != "" { // ผูกใบงาน → ใส่ในบันทึกการทำงานของใบงานด้วย
				tkMu.Lock()
				tkLoad()
				if t := tkFind(c.Ticket); t != nil {
					t.Log = append(t.Log, tlog{time.Now().Format(time.RFC3339), c.Text, c.By})
					t.Updated = time.Now().Format(time.RFC3339)
					tkSave()
				}
				tkMu.Unlock()
			}
		case b.Delete != 0:
			out := repairs[:0]
			for _, x := range repairs {
				if x.ID != b.Delete {
					out = append(out, x)
				}
			}
			repairs = out
		default:
			fail(w, "bad request")
			return
		}
		rpSave()
	}
	ips := map[string]bool{} // ?ip=a,b,c (รวม IP เก่าของเครื่องเดียวกัน)
	for _, s := range strings.Split(r.URL.Query().Get("ip"), ",") {
		if s = strings.TrimSpace(s); s != "" {
			ips[s] = true
		}
	}
	out := []repair{}
	for _, x := range repairs {
		if len(ips) == 0 || ips[x.IP] {
			out = append(out, x)
		}
	}
	tm := func(s string) time.Time { t, _ := time.Parse(time.RFC3339, s); return t }
	sort.Slice(out, func(i, j int) bool { return tm(out[i].At).After(tm(out[j].At)) })
	writeJSON(w, out)
}
