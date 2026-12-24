package main

// ผู้ใช้ root + ซิงก์ข้อมูลระหว่างเครื่องของผู้ดูแลเอง (ไม่ใช้คลาวด์)
// - ทุกเครื่องเก็บข้อมูลครบชุด แก้ได้ทุกเครื่อง ค่าที่แก้ทีหลังชนะ (ต่อรายการ)
// - คุยกันผ่าน IP ของ Tailscale พอร์ต 47803 เท่านั้น ต้องมีกุญแจวง (ได้ตอนเข้าร่วมด้วยรหัส root)
// - หาการเปลี่ยนแปลงโดยเทียบแฮชของแต่ละรายการกับรอบก่อน จึงไม่ต้องแก้โค้ดเดิมทุกจุดที่บันทึกข้อมูล

import (
	"bytes"
	"crypto/pbkdf2"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

const syncPort = "47803"

type syncItem struct {
	T int64  `json:"t"`           // เวลาแก้ล่าสุด (มิลลิวินาที)
	D bool   `json:"d,omitempty"` // ถูกลบ
	H string `json:"h,omitempty"` // แฮชของค่าในเครื่องนี้
}

type syncPeer struct {
	Name   string `json:"name"`
	LastOK int64  `json:"lastOK,omitempty"` // ซิงก์สำเร็จล่าสุด (ms)
}

type syncState struct {
	Key      string                         `json:"key,omitempty"` // กุญแจวง
	PwSalt   string                         `json:"pwSalt,omitempty"`
	PwHash   string                         `json:"pwHash,omitempty"`
	Items    map[string]map[string]syncItem `json:"items,omitempty"`
	Peers    map[string]*syncPeer           `json:"peers,omitempty"` // key = IP VPN
	Sessions map[string]int64               `json:"sessions,omitempty"`
}

var (
	syncMu   sync.Mutex
	sst      syncState
	sstOK    bool
	syncKick = make(chan struct{}, 1)
	joinFail struct {
		sync.Mutex
		n    int
		last time.Time
	}
)

func syncPath() string { return filepath.Join(filepath.Dir(cfgPath()), "sync.json") }

// ต้องถือ syncMu
func sstLoad() {
	if sstOK {
		return
	}
	sstOK = true
	if b, err := os.ReadFile(syncPath()); err == nil {
		json.Unmarshal(b, &sst)
	}
	if sst.Items == nil {
		sst.Items = map[string]map[string]syncItem{}
	}
	if sst.Peers == nil {
		sst.Peers = map[string]*syncPeer{}
	}
	if sst.Sessions == nil {
		sst.Sessions = map[string]int64{}
	}
}

// ต้องถือ syncMu
func sstSave() {
	os.MkdirAll(filepath.Dir(syncPath()), 0o700)
	b, _ := json.Marshal(sst)
	os.WriteFile(syncPath(), b, 0o600)
}

func nowMs() int64 { return time.Now().UnixMilli() }

func hashRaw(b []byte) string {
	h := sha256.Sum256(b)
	return hex.EncodeToString(h[:8])
}

// ---------- ชุดข้อมูลที่ซิงก์ ----------

type dataset struct {
	name  string
	get   func() map[string]json.RawMessage
	apply func(map[string]json.RawMessage) // ค่า nil = ลบ
}

func rawOf(v any) json.RawMessage { b, _ := json.Marshal(v); return b }

type sharedSettings struct {
	InstKey string          `json:"instKey,omitempty"`
	InstPw  string          `json:"instPw,omitempty"`
	TsOID   string          `json:"tsOid,omitempty"`
	TsOSec  string          `json:"tsOsec,omitempty"`
	Line    lineCfg         `json:"line"`
	TG      tgCfg           `json:"telegram"`
	Notify  map[string]bool `json:"notify,omitempty"`
	Watch   map[string]bool `json:"watch,omitempty"`
	Omada   omadaCfg        `json:"omada"`
	Ruijie  ruijieCfg       `json:"ruijie"`
}

// keepSet คืนค่าใหม่ถ้ามีค่า ไม่งั้นเก็บของเดิมไว้
func keepSet(incoming, local string) string {
	if incoming != "" {
		return incoming
	}
	return local
}

var datasets = []dataset{
	{"auth", func() map[string]json.RawMessage {
		// ถูกเรียกขณะถือ syncMu อยู่แล้ว
		if sst.PwHash == "" {
			return map[string]json.RawMessage{}
		}
		return map[string]json.RawMessage{"root": rawOf(map[string]string{"s": sst.PwSalt, "h": sst.PwHash})}
	}, func(m map[string]json.RawMessage) {
		if v := m["root"]; v != nil {
			var x struct{ S, H string }
			if json.Unmarshal(v, &x) == nil && x.H != "" {
				sst.PwSalt, sst.PwHash = x.S, x.H
			}
		}
	}},
	{"settings", func() map[string]json.RawMessage {
		cfgMu.Lock()
		defer cfgMu.Unlock()
		return map[string]json.RawMessage{"all": rawOf(sharedSettings{cfg.InstKey, cfg.InstPw, cfg.TsOID, cfg.TsOSecret, cfg.Line, cfg.Telegram, cfg.Notify, cfg.Watch, cfg.Omada, cfg.Ruijie})}
	}, func(m map[string]json.RawMessage) {
		v := m["all"]
		if v == nil {
			return
		}
		var s sharedSettings
		if json.Unmarshal(v, &s) != nil {
			return
		}
		cfgMu.Lock()
		// ค่าว่างจากเครื่องอื่นต้องไม่ไปทับของที่ตั้งไว้แล้ว — เครื่องที่ยังไม่ได้ตั้ง
		// จะได้ไม่ลบรหัส/การเชื่อมต่อของเครื่องที่ตั้งไว้ (เคยทำ Omada หายมาแล้ว)
		cfg.InstKey = keepSet(s.InstKey, cfg.InstKey)
		cfg.InstPw = keepSet(s.InstPw, cfg.InstPw)
		cfg.TsOID = keepSet(s.TsOID, cfg.TsOID)
		cfg.TsOSecret = keepSet(s.TsOSec, cfg.TsOSecret)
		if s.Line.Token != "" || cfg.Line.Token == "" {
			cfg.Line = s.Line
		}
		if s.TG.Token != "" || cfg.Telegram.Token == "" {
			if s.TG.Token == cfg.Telegram.Token { // เครื่องที่ยังไม่รู้ Chat ID ต้องไม่ลบของเรา
				s.TG.ChatID = keepSet(s.TG.ChatID, cfg.Telegram.ChatID)
			}
			cfg.Telegram = s.TG
		}
		if len(s.Notify) > 0 || len(cfg.Notify) == 0 {
			cfg.Notify = s.Notify
		}
		if len(s.Watch) > 0 || len(cfg.Watch) == 0 {
			cfg.Watch = s.Watch
		}
		if s.Omada.Email != "" || cfg.Omada.Email == "" {
			cfg.Omada = s.Omada
		}
		if s.Ruijie.AppID != "" || cfg.Ruijie.AppID == "" {
			cfg.Ruijie = s.Ruijie
		}
		saveCfg()
		cfgMu.Unlock()
	}},
	{"merged", func() map[string]json.RawMessage {
		cfgMu.Lock()
		defer cfgMu.Unlock()
		out := map[string]json.RawMessage{}
		for k, v := range cfg.Merged {
			out[k] = rawOf(v)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		cfgMu.Lock()
		if cfg.Merged == nil {
			cfg.Merged = map[string]mergeRec{}
		}
		for k, v := range m {
			var x mergeRec
			if v == nil || json.Unmarshal(v, &x) != nil {
				delete(cfg.Merged, k)
			} else {
				cfg.Merged[k] = x
			}
		}
		saveCfg()
		cfgMu.Unlock()
	}},
	{"labels", func() map[string]json.RawMessage {
		cfgMu.Lock()
		defer cfgMu.Unlock()
		out := map[string]json.RawMessage{}
		for k, v := range cfg.Labels {
			out[k] = rawOf(v)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		cfgMu.Lock()
		if cfg.Labels == nil {
			cfg.Labels = map[string]label{}
		}
		for k, v := range m {
			var l label
			if v == nil || json.Unmarshal(v, &l) != nil {
				delete(cfg.Labels, k)
			} else {
				cfg.Labels[k] = l
			}
		}
		saveCfg()
		cfgMu.Unlock()
	}},
	{"groups", func() map[string]json.RawMessage {
		cfgMu.Lock()
		defer cfgMu.Unlock()
		out := map[string]json.RawMessage{}
		for _, g := range cfg.Groups {
			out[g.ID] = rawOf(g)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		cfgMu.Lock()
		idx := map[string]int{}
		for i, g := range cfg.Groups {
			idx[g.ID] = i
		}
		var add []group
		del := map[string]bool{}
		for k, v := range m {
			var g group
			if v == nil || json.Unmarshal(v, &g) != nil || g.ID != k {
				del[k] = true
				continue
			}
			if i, ok := idx[k]; ok {
				cfg.Groups[i] = g
			} else {
				add = append(add, g)
			}
		}
		gs := cfg.Groups[:0]
		for _, g := range cfg.Groups {
			if !del[g.ID] {
				gs = append(gs, g)
			}
		}
		cfg.Groups = append(gs, add...)
		sort.SliceStable(cfg.Groups, func(i, j int) bool { return cfg.Groups[i].Order < cfg.Groups[j].Order })
		saveCfg()
		cfgMu.Unlock()
	}},
	{"history", func() map[string]json.RawMessage {
		histMu.Lock()
		defer histMu.Unlock()
		histLoad()
		out := map[string]json.RawMessage{}
		for _, e := range history {
			out[strconv.FormatInt(e.ID, 10)] = rawOf(e)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		histMu.Lock()
		histLoad()
		idx := map[int64]int{}
		for i, e := range history {
			idx[e.ID] = i
		}
		del := map[int64]bool{}
		for k, v := range m {
			id, _ := strconv.ParseInt(k, 10, 64)
			var e histEntry
			if v == nil || json.Unmarshal(v, &e) != nil || e.ID != id {
				del[id] = true
				continue
			}
			if i, ok := idx[id]; ok {
				history[i] = e
			} else {
				history = append(history, e)
			}
		}
		hs := history[:0]
		for _, e := range history {
			if !del[e.ID] {
				hs = append(hs, e)
			}
		}
		history = hs
		sort.SliceStable(history, func(i, j int) bool { return history[i].ID < history[j].ID })
		histSave()
		histMu.Unlock()
	}},
	{"repairs", func() map[string]json.RawMessage {
		rpMu.Lock()
		defer rpMu.Unlock()
		rpLoad()
		out := map[string]json.RawMessage{}
		for _, e := range repairs {
			out[strconv.FormatInt(e.ID, 10)] = rawOf(e)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		rpMu.Lock()
		rpLoad()
		idx := map[int64]int{}
		for i, e := range repairs {
			idx[e.ID] = i
		}
		del := map[int64]bool{}
		for k, v := range m {
			id, _ := strconv.ParseInt(k, 10, 64)
			var e repair
			if v == nil || json.Unmarshal(v, &e) != nil || e.ID != id {
				del[id] = true
				continue
			}
			if i, ok := idx[id]; ok {
				repairs[i] = e
			} else {
				repairs = append(repairs, e)
			}
		}
		rs := repairs[:0]
		for _, e := range repairs {
			if !del[e.ID] {
				rs = append(rs, e)
			}
		}
		repairs = rs
		sort.SliceStable(repairs, func(i, j int) bool { return repairs[i].ID < repairs[j].ID })
		rpSave()
		rpMu.Unlock()
	}},
	{"inventory", func() map[string]json.RawMessage {
		invMu.Lock()
		defer invMu.Unlock()
		out := map[string]json.RawMessage{}
		for k, v := range invLoad() {
			out[k] = rawOf(v)
		}
		return out
	}, func(m map[string]json.RawMessage) {
		invMu.Lock()
		inv := invLoad()
		for k, v := range m {
			var r invRecord
			if v == nil || json.Unmarshal(v, &r) != nil {
				delete(inv, k)
			} else {
				inv[k] = r
			}
		}
		b, _ := json.Marshal(inv)
		os.WriteFile(invPath(), b, 0o600)
		invMu.Unlock()
	}},
}

func dsByName(n string) *dataset {
	for i := range datasets {
		if datasets[i].name == n {
			return &datasets[i]
		}
	}
	return nil
}

// ต้องถือ syncMu · ts = เวลาที่จะประทับให้รายการที่เปลี่ยนในเครื่องนี้
func syncScan(ts int64) {
	for _, d := range datasets {
		cur := d.get()
		st := sst.Items[d.name]
		if st == nil {
			st = map[string]syncItem{}
			sst.Items[d.name] = st
		}
		for k, v := range cur {
			h := hashRaw(v)
			if it, ok := st[k]; !ok || it.D || it.H != h {
				st[k] = syncItem{T: ts, H: h}
			}
		}
		for k, it := range st {
			if _, ok := cur[k]; !ok && !it.D {
				st[k] = syncItem{T: ts, D: true}
			}
		}
		// ทิ้งรายการลบที่เก่ากว่า 90 วัน
		for k, it := range st {
			if it.D && ts-it.T > 90*24*3600*1000 {
				delete(st, k)
			}
		}
	}
}

type wireItem struct {
	T int64           `json:"t"`
	D bool            `json:"d,omitempty"`
	V json.RawMessage `json:"v,omitempty"`
}

type digest map[string]map[string]int64 // ds → key → t (ติดลบ = ลบ)

// ต้องถือ syncMu
func syncDigest() digest {
	d := digest{}
	for ds, m := range sst.Items {
		x := map[string]int64{}
		for k, it := range m {
			if it.D {
				x[k] = -it.T
			} else {
				x[k] = it.T
			}
		}
		d[ds] = x
	}
	return d
}

func absT(t int64) int64 {
	if t < 0 {
		return -t
	}
	return t
}

// ต้องถือ syncMu
func syncRoot() string {
	var keys []string
	for ds, m := range sst.Items {
		for k, it := range m {
			keys = append(keys, ds+"\x00"+k+"\x00"+strconv.FormatInt(it.T, 10)+strconv.FormatBool(it.D))
		}
	}
	sort.Strings(keys)
	return hashRaw([]byte(strings.Join(keys, "\n")))
}

// ต้องถือ syncMu · เทียบ digest ของอีกฝั่ง: คืนรายการที่เครื่องนี้ใหม่กว่า + รายการที่อีกฝั่งใหม่กว่า
func syncCompare(their digest) (give map[string]map[string]wireItem, need map[string][]string) {
	give, need = map[string]map[string]wireItem{}, map[string][]string{}
	for ds, mine := range sst.Items {
		d := dsByName(ds)
		if d == nil {
			continue
		}
		var cur map[string]json.RawMessage
		for k, it := range mine {
			tt, ok := their[ds][k]
			if ok && absT(tt) >= it.T {
				continue
			}
			if cur == nil {
				cur = d.get()
			}
			w := wireItem{T: it.T, D: it.D}
			if !it.D {
				v, ok := cur[k]
				if !ok {
					continue
				}
				w.V = v
			}
			if give[ds] == nil {
				give[ds] = map[string]wireItem{}
			}
			give[ds][k] = w
		}
	}
	for ds, m := range their {
		if dsByName(ds) == nil {
			continue
		}
		for k, tt := range m {
			if it, ok := sst.Items[ds][k]; !ok || absT(tt) > it.T {
				need[ds] = append(need[ds], k)
			}
		}
	}
	return
}

// ต้องถือ syncMu · รับรายการจากอีกฝั่ง (เฉพาะที่ใหม่กว่าของเรา)
func syncMerge(items map[string]map[string]wireItem) int {
	n := 0
	for ds, m := range items {
		d := dsByName(ds)
		if d == nil {
			continue
		}
		st := sst.Items[ds]
		if st == nil {
			st = map[string]syncItem{}
			sst.Items[ds] = st
		}
		apply := map[string]json.RawMessage{}
		ts := map[string]wireItem{}
		for k, w := range m {
			if it, ok := st[k]; ok && it.T >= w.T {
				continue
			}
			if w.D {
				apply[k] = nil
			} else if len(w.V) > 0 && len(w.V) < 2<<20 {
				apply[k] = w.V
			} else {
				continue
			}
			ts[k] = w
		}
		if len(apply) == 0 {
			continue
		}
		d.apply(apply)
		cur := d.get()
		for k, w := range ts {
			if v, ok := cur[k]; ok && !w.D {
				st[k] = syncItem{T: w.T, H: hashRaw(v)}
			} else {
				st[k] = syncItem{T: w.T, D: true}
			}
			n++
		}
	}
	return n
}

// ---------- รหัส root / session ----------

func pwHash(pw, saltHex string) string {
	salt, _ := hex.DecodeString(saltHex)
	k, _ := pbkdf2.Key(sha256.New, pw, salt, 200000, 32)
	return hex.EncodeToString(k)
}

// ต้องถือ syncMu
func pwCheck(pw string) bool {
	if sst.PwHash == "" || pw == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(pwHash(pw, sst.PwSalt)), []byte(sst.PwHash)) == 1
}

func sessHash(s string) string { h := sha256.Sum256([]byte(s)); return hex.EncodeToString(h[:]) }

// ต้องถือ syncMu
func sessNew(remember bool) string {
	s := randHex(24)
	exp := time.Now().Add(12 * time.Hour)
	if remember {
		exp = time.Now().Add(30 * 24 * time.Hour)
	}
	now := nowMs()
	for k, e := range sst.Sessions {
		if e < now {
			delete(sst.Sessions, k)
		}
	}
	sst.Sessions[sessHash(s)] = exp.UnixMilli()
	return s
}

func sessValid(s string) bool {
	if len(s) < 16 {
		return false
	}
	syncMu.Lock()
	defer syncMu.Unlock()
	sstLoad()
	if sst.PwHash == "" {
		return false
	}
	e, ok := sst.Sessions[sessHash(s)]
	return ok && e > nowMs()
}

// ---------- คุยกับเครื่องอื่น ----------

var syncClient = &http.Client{Timeout: 30 * time.Second}

func peerAddr(ip string) string {
	if strings.Contains(ip, ":") {
		return ip // ใช้ตอนทดสอบ (ระบุพอร์ตมาเอง)
	}
	return net.JoinHostPort(ip, syncPort)
}

func peerPost(ip, path, key string, in, out any) error {
	b, _ := json.Marshal(in)
	req, _ := http.NewRequest("POST", "http://"+peerAddr(ip)+path, bytes.NewReader(b))
	req.Header.Set("Content-Type", "application/json")
	if key != "" {
		req.Header.Set("X-RD-Key", key)
	}
	req.Header.Set("X-RD-Name", hostName())
	if tgReady() {
		req.Header.Set(leadHeader, "1")
	}
	res, err := syncClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	body, _ := io.ReadAll(io.LimitReader(res.Body, 64<<20))
	if res.StatusCode != 200 {
		var e struct{ Error string }
		json.Unmarshal(body, &e)
		if e.Error == "" {
			e.Error = res.Status
		}
		return fmt.Errorf("%s", e.Error)
	}
	if out != nil {
		return json.Unmarshal(body, out)
	}
	return nil
}

func hostName() string { h, _ := os.Hostname(); return h }

// syncWith ซิงก์กับเครื่องเดียว: เทียบแฮชรวม → ส่ง digest → รับของใหม่ → ส่งของที่อีกฝั่งขอ
func syncWith(ip string) error {
	syncMu.Lock()
	key := sst.Key
	root := syncRoot()
	syncMu.Unlock()
	if key == "" {
		return fmt.Errorf("ยังไม่ได้เข้าร่วม")
	}
	var chk struct {
		Same bool   `json:"same"`
		Name string `json:"name"`
		Bot  bool   `json:"bot"`
	}
	if err := peerPost(ip, "/s/check", key, map[string]string{"root": root}, &chk); err != nil {
		return err
	}
	leadNote(ip, chk.Bot)
	if !chk.Same {
		syncMu.Lock()
		dg := syncDigest()
		syncMu.Unlock()
		var res struct {
			Items map[string]map[string]wireItem `json:"items"`
			Need  map[string][]string            `json:"need"`
		}
		if err := peerPost(ip, "/s/digest", key, map[string]any{"d": dg}, &res); err != nil {
			return err
		}
		syncMu.Lock()
		syncMerge(res.Items)
		push := map[string]map[string]wireItem{}
		for ds, keys := range res.Need {
			d := dsByName(ds)
			if d == nil {
				continue
			}
			cur := d.get()
			for _, k := range keys {
				it, ok := sst.Items[ds][k]
				if !ok {
					continue
				}
				w := wireItem{T: it.T, D: it.D}
				if !it.D {
					if w.V = cur[k]; w.V == nil {
						continue
					}
				}
				if push[ds] == nil {
					push[ds] = map[string]wireItem{}
				}
				push[ds][k] = w
			}
		}
		sstSave()
		syncMu.Unlock()
		if len(push) > 0 {
			if err := peerPost(ip, "/s/push", key, map[string]any{"items": push}, nil); err != nil {
				return err
			}
		}
	}
	syncMu.Lock()
	p := sst.Peers[ip]
	if p == nil {
		p = &syncPeer{}
		sst.Peers[ip] = p
	}
	if chk.Name != "" {
		p.Name = chk.Name
	}
	p.LastOK = nowMs()
	sstSave()
	syncMu.Unlock()
	return nil
}

// ---------- ตัวฟังบน IP VPN ----------

func syncMux() http.Handler {
	mux := http.NewServeMux()
	authed := func(h func(http.ResponseWriter, *http.Request)) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			syncMu.Lock()
			sstLoad()
			key := sst.Key
			syncMu.Unlock()
			if r.Method != "POST" || key == "" || subtle.ConstantTimeCompare([]byte(r.Header.Get("X-RD-Key")), []byte(key)) != 1 {
				time.Sleep(300 * time.Millisecond)
				http.Error(w, `{"error":"forbidden"}`, 403)
				return
			}
			h(w, r)
		}
	}
	read := func(r *http.Request, v any) error {
		return json.NewDecoder(io.LimitReader(r.Body, 64<<20)).Decode(v)
	}
	// ข้อมูลจากเครื่องลูก (ไม่ต้องมีกุญแจวง · invReceive รับเฉพาะ IP ที่อยู่ใน Tailscale ของเรา)
	mux.HandleFunc("/inv", invReceive)
	// งานสคริปต์: เครื่องลูกมารับงาน/ส่งผล (ตรวจ IP ผู้ส่ง · งานลงลายเซ็น Ed25519)
	mux.HandleFunc("/jobs", scJobsHandler)
	mux.HandleFunc("/jobres", scResHandler)
	mux.HandleFunc("/push", adminPush)
	// ให้เครื่องใหม่รู้ว่าเครื่องนี้มี RemoteDesk ผู้ดูแล (ไม่บอกข้อมูลอื่น)
	mux.HandleFunc("/s/hello", func(w http.ResponseWriter, r *http.Request) {
		syncMu.Lock()
		sstLoad()
		joined := sst.Key != ""
		syncMu.Unlock()
		writeJSON(w, map[string]any{"app": "remotedesk", "name": hostName(), "joined": joined})
	})
	// เข้าร่วมวงด้วยรหัส root
	mux.HandleFunc("/s/join", func(w http.ResponseWriter, r *http.Request) {
		var b struct{ Pw string }
		if r.Method != "POST" || json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&b) != nil {
			fail(w, "bad request")
			return
		}
		joinFail.Lock()
		wait := time.Duration(joinFail.n) * time.Second
		if time.Since(joinFail.last) > 10*time.Minute {
			joinFail.n, wait = 0, 0
		}
		joinFail.Unlock()
		time.Sleep(time.Second + min(wait, 30*time.Second))
		syncMu.Lock()
		sstLoad()
		ok := sst.Key != "" && pwCheck(b.Pw)
		key := sst.Key
		syncMu.Unlock()
		if !ok {
			joinFail.Lock()
			joinFail.n++
			joinFail.last = time.Now()
			joinFail.Unlock()
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(403)
			json.NewEncoder(w).Encode(map[string]string{"error": "รหัสผ่านไม่ถูกต้อง"})
			return
		}
		writeJSON(w, map[string]any{"key": key, "name": hostName()})
	})
	mux.HandleFunc("/s/check", authed(func(w http.ResponseWriter, r *http.Request) {
		var b struct{ Root string }
		read(r, &b)
		leadFromRequest(r)
		syncMu.Lock()
		syncScan(nowMs())
		same := syncRoot() == b.Root
		sstSave()
		syncMu.Unlock()
		// จำเครื่องที่ติดต่อมา เพื่อให้เครื่องนี้ซิงก์กลับและนับรายการรอซิงก์ได้
		if ip, _, err := net.SplitHostPort(r.RemoteAddr); err == nil && adminIPRe.MatchString(ip) && os.Getenv("REMOTEDESK_SYNC_PEERS") == "" {
			syncMu.Lock()
			if sst.Peers[ip] == nil {
				sst.Peers[ip] = &syncPeer{Name: r.Header.Get("X-RD-Name")}
				sstSave()
			}
			syncMu.Unlock()
			syncLnMu.Lock()
			if _, ok := syncFound[ip]; !ok {
				syncFound[ip] = r.Header.Get("X-RD-Name")
			}
			syncLnMu.Unlock()
		}
		writeJSON(w, map[string]any{"same": same, "name": hostName(), "bot": tgReady()})
	}))
	mux.HandleFunc("/s/digest", authed(func(w http.ResponseWriter, r *http.Request) {
		var b struct{ D digest }
		if read(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		syncMu.Lock()
		give, need := syncCompare(b.D)
		syncMu.Unlock()
		writeJSON(w, map[string]any{"items": give, "need": need})
	}))
	mux.HandleFunc("/s/push", authed(func(w http.ResponseWriter, r *http.Request) {
		var b struct {
			Items map[string]map[string]wireItem
		}
		if read(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		syncMu.Lock()
		syncMerge(b.Items)
		sstSave()
		syncMu.Unlock()
		writeJSON(w, map[string]any{"ok": true})
	}))
	return mux
}

// ---------- วนซิงก์ ----------

var (
	syncLnMu   sync.Mutex
	syncLn     net.Listener
	syncLnAddr string
	syncFound  = map[string]string{} // IP → ชื่อเครื่อง ที่มี RemoteDesk ผู้ดูแล (จาก hello)
	syncLastHi time.Time
	syncStat   struct {
		sync.Mutex
		online int
		err    string
	}
)

func myVPNIP() string {
	if st, err := tailscaleStatus(); err == nil && st.Self != nil && st.BackendState == "Running" {
		if ip := ipv4(st.Self.TailscaleIPs); adminIPRe.MatchString(ip) {
			return ip
		}
	}
	return ""
}

// onlinePeers คืน IP ของเครื่องที่ออนไลน์ในวง VPN (ทดสอบ: REMOTEDESK_SYNC_PEERS="127.0.0.1:47813,…")
func onlinePeers() []string {
	if v := os.Getenv("REMOTEDESK_SYNC_PEERS"); v != "" {
		return strings.Split(v, ",")
	}
	var out []string
	if st, err := tailscaleStatus(); err == nil {
		for _, p := range st.Peer {
			if ip := ipv4(p.TailscaleIPs); p.Online && adminIPRe.MatchString(ip) {
				out = append(out, ip)
			}
		}
	}
	return out
}

func hello(ip string) (name string, joined bool, ok bool) {
	c := &http.Client{Timeout: 3 * time.Second}
	res, err := c.Get("http://" + peerAddr(ip) + "/s/hello")
	if err != nil {
		return
	}
	defer res.Body.Close()
	var h struct {
		App    string
		Name   string
		Joined bool
	}
	if json.NewDecoder(io.LimitReader(res.Body, 4096)).Decode(&h) != nil || h.App != "remotedesk" {
		return
	}
	return h.Name, h.Joined, true
}

// discover ถามทุกเครื่องที่ออนไลน์ว่ามี RemoteDesk ผู้ดูแลไหม (ทำทุก 2 นาที)
func discover(force bool) map[string]string {
	syncLnMu.Lock()
	fresh := !force && time.Since(syncLastHi) < 2*time.Minute
	syncLnMu.Unlock()
	if !fresh {
		found := map[string]string{}
		var mu sync.Mutex
		var wg sync.WaitGroup
		for _, ip := range onlinePeers() {
			wg.Add(1)
			go func(ip string) {
				defer wg.Done()
				if n, j, ok := hello(ip); ok && j {
					mu.Lock()
					found[ip] = n
					mu.Unlock()
				}
			}(ip)
		}
		wg.Wait()
		syncLnMu.Lock()
		syncFound, syncLastHi = found, time.Now()
		syncLnMu.Unlock()
	}
	syncLnMu.Lock()
	defer syncLnMu.Unlock()
	out := map[string]string{}
	for k, v := range syncFound {
		out[k] = v
	}
	return out
}

func syncListen() {
	want := ""
	if b := os.Getenv("REMOTEDESK_SYNC_BIND"); b != "" {
		want = b
	} else if ip := myVPNIP(); ip != "" {
		want = net.JoinHostPort(ip, syncPort)
	}
	syncLnMu.Lock()
	defer syncLnMu.Unlock()
	if syncLnAddr == want {
		return
	}
	if syncLn != nil {
		syncLn.Close()
		syncLn, syncLnAddr = nil, ""
	}
	if want != "" {
		if ln, err := net.Listen("tcp", want); err == nil {
			syncLn, syncLnAddr = ln, want
			go http.Serve(ln, syncMux())
		}
	}
}

func syncRound() {
	syncListen()
	syncMu.Lock()
	sstLoad()
	joined := sst.Key != ""
	if joined {
		syncScan(nowMs())
		sstSave()
	}
	syncMu.Unlock()
	if !joined {
		return
	}
	invPull() // รับข้อมูลเครื่องลูกที่รออยู่ แม้ไม่ได้เปิดหน้าโปรแกรม
	syncMu.Lock()
	syncScan(nowMs())
	syncMu.Unlock()
	peers := discover(false)
	online, lastErr := 0, ""
	for ip := range peers {
		if err := syncWith(ip); err != nil {
			lastErr = err.Error()
		} else {
			online++
		}
	}
	syncStat.Lock()
	syncStat.online, syncStat.err = online, lastErr
	syncStat.Unlock()
}

func syncLoop() {
	for {
		syncRound()
		select {
		case <-syncKick:
			time.Sleep(time.Second) // รวมหลายการแก้ไขเป็นรอบเดียว
		case <-time.After(20 * time.Second):
		}
	}
}

func kickSync() {
	select {
	case syncKick <- struct{}{}:
	default:
	}
}

// ---------- API หน้าเว็บ ----------

// GET → สถานะ · POST {action: setup|join|login|logout, pw, ip, remember}
func apiAuth(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		syncMu.Lock()
		sstLoad()
		hasPw, joined := sst.PwHash != "", sst.Key != ""
		syncMu.Unlock()
		res := map[string]any{"hasPw": hasPw, "joined": joined, "loggedIn": joined && sessValid(r.Header.Get("X-Session")), "me": hostName()}
		if !joined {
			var list []map[string]string
			for ip, n := range discover(r.URL.Query().Get("rescan") != "") {
				list = append(list, map[string]string{"ip": ip, "name": n})
			}
			sort.Slice(list, func(i, j int) bool { return list[i]["name"] < list[j]["name"] })
			res["found"] = list
		}
		writeJSON(w, res)
		return
	}
	var b struct {
		Action, Pw, IP string
		Remember       bool
	}
	if readBody(r, &b) != nil {
		fail(w, "bad request")
		return
	}
	switch b.Action {
	case "setup":
		if len(b.Pw) < 8 {
			fail(w, "รหัสผ่านต้องยาวอย่างน้อย 8 ตัว")
			return
		}
		syncMu.Lock()
		sstLoad()
		if sst.Key != "" || sst.PwHash != "" {
			syncMu.Unlock()
			fail(w, "ตั้งรหัสไว้แล้ว")
			return
		}
		sst.Key = randHex(32)
		sst.PwSalt = randHex(16)
		sst.PwHash = pwHash(b.Pw, sst.PwSalt)
		syncScan(nowMs())
		s := sessNew(b.Remember)
		sstSave()
		syncMu.Unlock()
		kickSync()
		writeJSON(w, map[string]any{"ok": true, "session": s})
	case "join":
		if !adminIPRe.MatchString(b.IP) && os.Getenv("REMOTEDESK_SYNC_PEERS") == "" {
			fail(w, "bad request")
			return
		}
		var res struct{ Key, Name string }
		if err := peerPost(b.IP, "/s/join", "", map[string]string{"pw": b.Pw}, &res); err != nil {
			fail(w, err.Error())
			return
		}
		if len(res.Key) != 64 {
			fail(w, "เครื่องนั้นตอบไม่ถูกต้อง")
			return
		}
		syncMu.Lock()
		sstLoad()
		sst.Key = res.Key
		// ข้อมูลเดิมในเครื่องนี้ให้ถือว่าเก่าสุด → ของในวงชนะเสมอ แต่รายการที่มีแค่ในเครื่องนี้ยังถูกส่งขึ้นวง
		sst.Items = map[string]map[string]syncItem{}
		syncScan(1)
		sst.Peers[b.IP] = &syncPeer{Name: res.Name}
		sstSave()
		syncMu.Unlock()
		if err := syncWith(b.IP); err != nil {
			fail(w, "เข้าร่วมแล้ว แต่ดึงข้อมูลไม่สำเร็จ: "+err.Error())
			return
		}
		syncMu.Lock()
		ok := pwCheck(b.Pw)
		s := ""
		if ok {
			s = sessNew(b.Remember)
		}
		sstSave()
		syncMu.Unlock()
		if !ok {
			fail(w, "ดึงข้อมูลแล้ว แต่ตรวจรหัสไม่ผ่าน ลอง Login ใหม่")
			return
		}
		writeJSON(w, map[string]any{"ok": true, "session": s})
	case "login":
		time.Sleep(400 * time.Millisecond)
		syncMu.Lock()
		sstLoad()
		if !pwCheck(b.Pw) {
			syncMu.Unlock()
			fail(w, "รหัสผ่านไม่ถูกต้อง")
			return
		}
		s := sessNew(b.Remember)
		sstSave()
		syncMu.Unlock()
		writeJSON(w, map[string]any{"ok": true, "session": s})
	case "logout":
		syncMu.Lock()
		sstLoad()
		delete(sst.Sessions, sessHash(r.Header.Get("X-Session")))
		sstSave()
		syncMu.Unlock()
		writeJSON(w, map[string]any{"ok": true})
	default:
		fail(w, "bad request")
	}
}

// GET /api/syncstat → สถานะซิงก์สำหรับมุมขวาบน
func apiSyncStat(w http.ResponseWriter, r *http.Request) {
	syncMu.Lock()
	sstLoad()
	var oldest int64 = -1
	var peers []map[string]any
	for ip, p := range sst.Peers {
		peers = append(peers, map[string]any{"ip": ip, "name": p.Name, "lastOK": p.LastOK})
		if oldest < 0 || p.LastOK < oldest {
			oldest = p.LastOK
		}
	}
	pending := 0
	if oldest >= 0 {
		for _, m := range sst.Items {
			for _, it := range m {
				if it.T > oldest {
					pending++
				}
			}
		}
	}
	syncMu.Unlock()
	online := 0
	for _, p := range peers {
		if nowMs()-p["lastOK"].(int64) < 90*1000 {
			online++
		}
	}
	syncStat.Lock()
	e := syncStat.err
	syncStat.Unlock()
	writeJSON(w, map[string]any{"online": online, "peers": peers, "pending": pending, "error": e})
}
