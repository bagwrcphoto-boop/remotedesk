package main

// กราฟย้อนหลัง + เฝ้าเน็ตโรงเรียน
// เก็บเป็นช่องละ 30 นาที แยกตามไซต์และเครื่องผู้ดูแลที่บันทึก (ซิงก์กันระหว่างเครื่องผู้ดูแล)

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type trendB struct {
	N   int                   `json:"n"`             // จำนวนรอบที่วัด
	D   float64               `json:"d"`             // ผลรวม bytes/s ขาลง
	U   float64               `json:"u"`             // ผลรวม bytes/s ขาขึ้น
	C   int                   `json:"c"`             // ผลรวมจำนวนเครื่องที่ต่อ
	Off int                   `json:"off"`           // รอบที่อุปกรณ์ Omada หลุดพร้อมกันทั้งหมด
	PN  int                   `json:"pn,omitempty"`  // รอบที่ ping เครื่องที่โรงเรียนได้
	PS  float64               `json:"ps,omitempty"`  // ผลรวม ms
	PX  int                   `json:"px,omitempty"`  // รอบที่ ping ไม่ตอบเลย (มีเครื่องออนไลน์แต่ไม่ตอบ)
	Dev map[string]float64    `json:"dev,omitempty"` // MAC อุปกรณ์ → ผลรวม bytes/s
	P   map[string][2]float64 `json:"p,omitempty"`   // "MAC|พอร์ต" → ผลรวม [รับ, ส่ง] bytes/s (มุมมอง Switch)
	CL  map[string][2]float64 `json:"cl,omitempty"`  // MAC เครื่องที่ต่อ → ผลรวม [ลง, ขึ้น] bytes/s
}

const slotMs = 30 * 60 * 1000

var (
	trMu sync.Mutex
	tr   map[string]*trendB // "slotMs|siteID|writer"
)

func trPath() string { return filepath.Join(filepath.Dir(cfgPath()), "nettrend.json") }

// ต้องถือ trMu
func trLoad() {
	if tr != nil {
		return
	}
	tr = map[string]*trendB{}
	if b, err := os.ReadFile(trPath()); err == nil {
		json.Unmarshal(b, &tr)
	}
}

func trSave() {
	cut := nowMs() - 8*24*3600*1000
	for k := range tr {
		if t, _ := strconv.ParseInt(strings.SplitN(k, "|", 2)[0], 10, 64); t < cut {
			delete(tr, k)
		}
	}
	b, _ := json.Marshal(tr)
	os.WriteFile(trPath(), b, 0o600)
}

func siteAllOff(s omadaSite) bool {
	if len(s.Devices) < 2 {
		return false
	}
	for _, d := range s.Devices {
		if d.Online {
			return false
		}
	}
	return true
}

// clientRates: อัตราข้อมูลของแต่ละเครื่องจากผลต่างกับรอบก่อน
func clientRates(prev omadaSnap, sites []omadaSite, now int64) {
	dt := (now - prev.At) / 1000
	if prev.At == 0 || dt < 5 || dt > 300 {
		return
	}
	old := map[string]omadaClient{}
	for _, s := range prev.Sites {
		for _, c := range s.Clients {
			old[c.MAC] = c
		}
	}
	for i := range sites {
		for j := range sites[i].Clients {
			c := &sites[i].Clients[j]
			if o, ok := old[c.MAC]; ok && c.Down >= o.Down && c.Up >= o.Up {
				c.DRate, c.URate = (c.Down-o.Down)/dt, (c.Up-o.Up)/dt
			}
		}
	}
}

// devRate: ทราฟฟิกที่ไหลผ่านอุปกรณ์ = พอร์ตต้นทางที่เสียบอุปกรณ์นี้อยู่ (ถ้าหาไม่เจอ ใช้ผลรวมพอร์ตของตัวเอง)
func devRate(s omadaSite, d omadaDev) float64 {
	for _, x := range s.Devices {
		for _, p := range x.Ports {
			if p.Peer == d.Name {
				return float64(p.RxRate + p.TxRate)
			}
		}
	}
	var t int64
	for _, p := range d.Ports {
		t += p.TxRate
	}
	return float64(t)
}

// schoolPCs: เครื่องใน Tailscale ที่ชื่อตรงกับเครื่องที่ต่อ Omada ของไซต์นี้ (เครื่องที่อยู่โรงเรียนจริง)
func schoolPCs(s omadaSite, st *tsStatus) []string {
	if st == nil {
		return nil
	}
	names := map[string]bool{}
	for _, c := range s.Clients {
		names[strings.ToLower(c.Name)] = true
	}
	var ips []string
	for _, p := range st.Peer {
		if p.Online && names[strings.ToLower(p.HostName)] {
			if ip := ipv4(p.TailscaleIPs); ip != "" {
				ips = append(ips, ip)
			}
		}
	}
	sort.Strings(ips)
	if len(ips) > 3 {
		ips = ips[:3]
	}
	return ips
}

// pingAvg: ping ผ่าน Tailscale พร้อมกัน คืนค่าเฉลี่ย ms ของเครื่องที่ตอบ (ok=false ถ้าไม่มีเครื่องตอบ)
func pingAvg(ips []string) (float64, bool) {
	var mu sync.Mutex
	var wg sync.WaitGroup
	sum, n := 0.0, 0
	for _, ip := range ips {
		wg.Add(1)
		go func(ip string) {
			defer wg.Done()
			out, _ := ts(10*time.Second, "ping", "-c", "1", "--timeout", "4s", ip)
			if m := pongRe.FindStringSubmatch(out); m != nil {
				if v, err := strconv.ParseFloat(m[2], 64); err == nil {
					mu.Lock()
					sum += v
					n++
					mu.Unlock()
				}
			}
		}(ip)
	}
	wg.Wait()
	if n == 0 {
		return 0, false
	}
	return sum / float64(n), true
}

func trendRecord(sites []omadaSite, ms int64) {
	me := myVPNIP()
	if me == "" {
		me = "local"
	}
	st, _ := tailscaleStatus()
	slot := ms / slotMs * slotMs
	type pr struct {
		v       float64
		ok, try bool
	}
	pings := map[string]pr{}
	for _, s := range sites {
		if ips := schoolPCs(s, st); len(ips) > 0 {
			v, ok := pingAvg(ips)
			pings[s.ID] = pr{v, ok, true}
		}
	}
	trMu.Lock()
	defer trMu.Unlock()
	trLoad()
	for _, s := range sites {
		k := strconv.FormatInt(slot, 10) + "|" + s.ID + "|" + me
		b := tr[k]
		if b == nil {
			b = &trendB{}
			tr[k] = b
		}
		b.N++
		b.D += float64(s.Wan[0])
		b.U += float64(s.Wan[1])
		b.C += len(s.Clients)
		if siteAllOff(s) {
			b.Off++
		}
		if p := pings[s.ID]; p.try {
			if p.ok {
				b.PN++
				b.PS += p.v
			} else {
				b.PX++
			}
		}
		if b.Dev == nil {
			b.Dev = map[string]float64{}
		}
		if b.P == nil {
			b.P = map[string][2]float64{}
		}
		if b.CL == nil {
			b.CL = map[string][2]float64{}
		}
		for _, d := range s.Devices {
			if d.Online {
				b.Dev[d.MAC] += devRate(s, d)
				for _, pt := range d.Ports {
					if pt.Up {
						k := d.MAC + "|" + strconv.Itoa(pt.Port)
						v := b.P[k]
						v[0] += float64(pt.RxRate)
						v[1] += float64(pt.TxRate)
						b.P[k] = v
					}
				}
			}
		}
		for _, c := range s.Clients {
			if c.DRate > 0 || c.URate > 0 {
				v := b.CL[c.MAC]
				v[0] += float64(c.DRate)
				v[1] += float64(c.URate)
				b.CL[c.MAC] = v
			}
		}
	}
	trSave()
}

// ---------- ซิงก์ระหว่างเครื่องผู้ดูแล ----------

func trendDataset() dataset {
	return dataset{"nettrend", func() map[string]json.RawMessage {
		trMu.Lock()
		defer trMu.Unlock()
		trLoad()
		out := map[string]json.RawMessage{}
		for k, v := range tr {
			out[k] = rawOf(v)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		trMu.Lock()
		trLoad()
		for k, v := range m {
			var b trendB
			if v == nil || json.Unmarshal(v, &b) != nil {
				delete(tr, k)
			} else {
				tr[k] = &b
			}
		}
		trSave()
		trMu.Unlock()
	}}
}

func init() { datasets = append(datasets, trendDataset()) }

// ---------- API ----------

type trSlot struct {
	At   int64                 `json:"at"`
	D    *float64              `json:"d"` // null = ไม่มีข้อมูลช่วงนี้ (ไม่มีเครื่องผู้ดูแลเปิดอยู่)
	U    *float64              `json:"u"`
	C    *float64              `json:"c"`
	Ping *float64              `json:"ping"`
	St   string                `json:"st"` // none | ok | slow | down
	Dev  map[string]float64    `json:"dev,omitempty"`
	P    map[string][2]float64 `json:"p,omitempty"`
	CL   map[string][2]float64 `json:"cl,omitempty"`
}

// GET /api/nettrend?site=ID&range=24|7
func apiNetTrend(w http.ResponseWriter, r *http.Request) {
	site := r.URL.Query().Get("site")
	week := r.URL.Query().Get("range") == "7"
	step, n := int64(slotMs), 48
	if week {
		step, n = 4*slotMs, 84
	}
	now := nowMs()
	end := now/step*step + step
	start := end - int64(n)*step
	agg := make([]trendB, n)
	trMu.Lock()
	trLoad()
	for k, b := range tr {
		p := strings.SplitN(k, "|", 3)
		if len(p) < 3 || p[1] != site {
			continue
		}
		t, _ := strconv.ParseInt(p[0], 10, 64)
		if t < start || t >= end {
			continue
		}
		a := &agg[(t-start)/step]
		a.N += b.N
		a.D += b.D
		a.U += b.U
		a.C += b.C
		a.Off += b.Off
		a.PN += b.PN
		a.PS += b.PS
		a.PX += b.PX
		if a.Dev == nil {
			a.Dev = map[string]float64{}
		}
		for m, v := range b.Dev {
			a.Dev[m] += v
		}
		if a.P == nil {
			a.P = map[string][2]float64{}
		}
		for m, v := range b.P {
			x := a.P[m]
			a.P[m] = [2]float64{x[0] + v[0], x[1] + v[1]}
		}
		if a.CL == nil {
			a.CL = map[string][2]float64{}
		}
		for m, v := range b.CL {
			x := a.CL[m]
			a.CL[m] = [2]float64{x[0] + v[0], x[1] + v[1]}
		}
	}
	trMu.Unlock()
	f := func(v float64) *float64 { return &v }
	out := make([]trSlot, n)
	okN, allN := 0, 0
	for i, a := range agg {
		s := trSlot{At: start + int64(i)*step, St: "none"}
		if a.N > 0 {
			fn := float64(a.N)
			s.D, s.U, s.C = f(a.D/fn), f(a.U/fn), f(float64(a.C)/fn)
			if a.PN > 0 {
				s.Ping = f(a.PS / float64(a.PN))
			}
			s.Dev = map[string]float64{}
			for m, v := range a.Dev {
				s.Dev[m] = v / fn
			}
			s.P, s.CL = map[string][2]float64{}, map[string][2]float64{}
			for m, v := range a.P {
				s.P[m] = [2]float64{v[0] / fn, v[1] / fn}
			}
			for m, v := range a.CL {
				s.CL[m] = [2]float64{v[0] / fn, v[1] / fn}
			}
			switch {
			case a.Off*2 >= a.N:
				s.St = "down"
				s.D, s.U, s.Ping = nil, nil, nil
			case s.Ping != nil && *s.Ping > 150:
				s.St = "slow"
			default:
				s.St = "ok"
			}
			allN++
			if s.St != "down" {
				okN++
			}
		}
		out[i] = s
	}
	// เหตุการณ์เน็ตหลุด 30 วัน → ครั้ง/นาทีวันนี้ และชั่วโมงที่หลุดบ่อย
	ohMu.Lock()
	ohLoad()
	var evs []omEvent
	today := time.Now().Format("2006-01-02")
	todayN, todaySec := 0, int64(0)
	hrs := map[int]int{}
	name := ""
	omMu.Lock()
	for _, s := range omSnap.Sites {
		if s.ID == site {
			name = s.Name
		}
	}
	omMu.Unlock()
	for _, e := range oh.Events {
		if e.Site != name || (e.Kind != "netdown" && e.Kind != "netup") {
			continue
		}
		evs = append(evs, e)
		tm := time.UnixMilli(e.At)
		if e.Kind == "netdown" {
			hrs[tm.Hour()]++
			if tm.Format("2006-01-02") == today {
				todayN++
			}
		}
		if e.Kind == "netup" && tm.Format("2006-01-02") == today {
			sec, _ := strconv.ParseInt(e.Note, 10, 64)
			todaySec += sec
		}
	}
	if t, ok := oh.NetDown[site]; ok {
		todaySec += (now - t) / 1000
	}
	ohMu.Unlock()
	bestH, bestN, totN := -1, 0, 0
	for h, c := range hrs {
		totN += c
		if c > bestN {
			bestH, bestN = h, c
		}
	}
	sort.Slice(evs, func(i, j int) bool { return evs[i].At > evs[j].At })
	if len(evs) > 20 {
		evs = evs[:20]
	}
	var up *float64
	if allN > 0 {
		up = f(float64(okN) * 100 / float64(allN))
	}
	writeJSON(w, map[string]any{"slots": out, "step": step, "uptime": up, "todayN": todayN, "todaySec": todaySec,
		"peakHour": bestH, "peakN": bestN, "totN": totN, "events": evs})
}
