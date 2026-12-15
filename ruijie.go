package main

// Ruijie Cloud (Open API ทางการ · App ID + Secret จาก Ruijie Cloud ISP → การบริการ → การยืนยันตัวตน API)
// อ่านอย่างเดียว: รายชื่อโครงการ, อุปกรณ์ (AP/Switch/Gateway) และเครื่องที่ต่อ
// โควตา API 5,000 ครั้ง/วัน → ดึงทุก 3 นาที, รายชื่อโครงการทุก 1 ชม.

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type ruijieCfg struct {
	URL    string `json:"url,omitempty"`    // https://cloud-as.ruijienetworks.com
	AppID  string `json:"appid,omitempty"`  // ไม่ใช่ความลับ
	Secret string `json:"secret,omitempty"` // เก็บในไฟล์ตั้งค่าของผู้ใช้เท่านั้น ไม่ส่งกลับหน้าเว็บ
}

type rjDev struct {
	SN       string `json:"sn"`
	Name     string `json:"name"`
	Model    string `json:"model"`
	Type     string `json:"type"` // ap / switch / gateway
	Online   bool   `json:"online"`
	IP       string `json:"ip"`
	WanIP    string `json:"wanIp,omitempty"`
	MAC      string `json:"mac"`
	FW       string `json:"fw,omitempty"`
	LastSeen int64  `json:"lastSeen,omitempty"`
	Clients  int    `json:"clients"`
}

type rjClient struct {
	MAC      string `json:"mac"`
	IP       string `json:"ip"`
	Name     string `json:"name"`
	DevSN    string `json:"devSn"`
	DevName  string `json:"devName"`
	Wifi     bool   `json:"wifi"`
	SSID     string `json:"ssid,omitempty"`
	Band     string `json:"band,omitempty"`
	RSSI     int    `json:"rssi,omitempty"`
	Up       int64  `json:"up"`
	Down     int64  `json:"down"`
	UpRate   int64  `json:"upRate"`
	DownRate int64  `json:"downRate"`
	Since    int64  `json:"since,omitempty"`
	Kind     string `json:"kind,omitempty"`
}

type rjSite struct {
	ID      int64               `json:"id"`
	Name    string              `json:"name"`
	Devices []rjDev             `json:"devices"`
	Clients []rjClient          `json:"clients"`
	Topo    *rjNode             `json:"topo,omitempty"`
	Ports   map[string][]rjPort `json:"ports,omitempty"`
	Err     string              `json:"err,omitempty"`
}

// ผังจริงจาก Ruijie (ใครต่อกับใคร พอร์ตไหน)
type rjNode struct {
	Name   string   `json:"name"`
	Type   string   `json:"type"` // out / gateway / switch / ap
	SN     string   `json:"sn,omitempty"`
	Model  string   `json:"model,omitempty"`
	PP     string   `json:"pp,omitempty"` // พอร์ตฝั่งตัวแม่
	UP     string   `json:"up,omitempty"` // พอร์ตฝั่งตัวเอง (อัปลิงก์)
	Online bool     `json:"online"`
	IP     string   `json:"ip,omitempty"`
	Wl     bool     `json:"wl,omitempty"`
	Kids   []rjNode `json:"kids,omitempty"`
}

type rjPort struct {
	Name   string `json:"name"`
	Up     bool   `json:"up"`
	Speed  string `json:"speed,omitempty"`
	Enable bool   `json:"enable"`
	Medium string `json:"medium,omitempty"`
	Order  int    `json:"order"`
}

type rjCacheT struct {
	at    time.Time
	topo  *rjNode
	ports map[string][]rjPort
}

var (
	rjTopoC = map[int64]rjCacheT{}
	rjPortC = map[int64]rjCacheT{}
	rjCMu   sync.Mutex
)

func rjParseNode(m map[string]any) rjNode {
	t := strings.ToUpper(rjStr(m["deviceType"]))
	ty := "gateway"
	switch {
	case t == "OUT" || t == "EGRESS":
		ty = "out"
	case strings.Contains(t, "SW"):
		ty = "switch"
	case strings.Contains(t, "AP"):
		ty = "ap"
	case t == "":
		ty = rjClassify(m)
	}
	n := rjNode{Name: rjStr(m["name"]), Type: ty, SN: rjStr(m["deviceSn"]), Model: rjStr(m["productClass"]), PP: rjStr(m["parentPort"]), UP: rjStr(m["uplinkPort"]),
		Online: strings.EqualFold(rjStr(m["onlineStatus"]), "ON"), IP: rjStr(m["manageIp"]), Wl: m["isWirelessLink"] == true}
	if ty == "out" {
		n.Online = true
	}
	if kids, ok := m["children"].([]any); ok {
		for _, k := range kids {
			if km, ok := k.(map[string]any); ok {
				if km["terminal"] == true {
					continue
				}
				n.Kids = append(n.Kids, rjParseNode(km))
			}
		}
	}
	return n
}

// ดึงผัง (ทุก 30 นาที) — ถ้าบัญชีไม่รองรับ จำไว้ 6 ชม.
func rjGetTopo(c ruijieCfg, tok string, gid int64) (*rjNode, error) {
	rjCMu.Lock()
	ce, ok := rjTopoC[gid]
	rjCMu.Unlock()
	if ok && time.Since(ce.at) < 30*time.Minute {
		return ce.topo, nil
	}
	if rjModeGet("topo") == "none" {
		return nil, nil
	}
	var r map[string]any
	err := rjCall(c, http.MethodGet, "/service/api/topology/info/"+fmt.Sprint(gid), url.Values{"access_token": {tok}, "with_wired_terminal": {"false"}}, nil, &r)
	if err == errRjToken {
		return nil, err
	}
	var tp *rjNode
	if err == nil {
		if d, ok := r["data"].(map[string]any); ok {
			n := rjParseNode(d)
			tp = &n
			rjModeSet("topo", "ok")
		}
	} else if strings.Contains(err.Error(), "HTTP 404") || strings.HasPrefix(err.Error(), "Ruijie:") {
		rjModeSet("topo", "none")
	}
	rjCMu.Lock()
	rjTopoC[gid] = rjCacheT{at: time.Now(), topo: tp}
	rjCMu.Unlock()
	return tp, nil
}

// สถานะพอร์ตของ Switch/เราเตอร์ทั้งโครงการในครั้งเดียว (ทุก 9 นาที)
func rjGetPorts(c ruijieCfg, tok string, gid int64, sns []string) (map[string][]rjPort, error) {
	rjCMu.Lock()
	ce, ok := rjPortC[gid]
	rjCMu.Unlock()
	if ok && time.Since(ce.at) < 9*time.Minute {
		return ce.ports, nil
	}
	if len(sns) == 0 || rjModeGet("ports") == "none" {
		return nil, nil
	}
	var r map[string]any
	err := rjCall(c, http.MethodPost, "/service/api/maint/devices/port", url.Values{"access_token": {tok}}, map[string]any{"snList": sns}, &r)
	if err == errRjToken {
		return nil, err
	}
	var out map[string][]rjPort
	if err == nil {
		if pm, ok := r["portMap"].(map[string]any); ok {
			out = map[string][]rjPort{}
			for sn, v := range pm {
				arr, _ := v.([]any)
				for _, p := range arr {
					m, _ := p.(map[string]any)
					if m == nil {
						continue
					}
					out[sn] = append(out[sn], rjPort{Name: rjStr(m["name"]), Up: strings.EqualFold(rjStr(m["status"]), "Up"), Speed: rjStr(m["speed"]),
						Enable: rjStr(m["enable"]) != "false", Medium: rjStr(m["mediumType"]), Order: int(rjNum(m["order"]))})
				}
				sort.SliceStable(out[sn], func(i, j int) bool { return out[sn][i].Order < out[sn][j].Order })
			}
			rjModeSet("ports", "ok")
		}
	} else if strings.Contains(err.Error(), "HTTP 404") || strings.HasPrefix(err.Error(), "Ruijie:") {
		rjModeSet("ports", "none")
	}
	rjCMu.Lock()
	rjPortC[gid] = rjCacheT{at: time.Now(), ports: out}
	rjCMu.Unlock()
	return out, nil
}

type rjSnap struct {
	At     int64             `json:"at"`
	Err    string            `json:"err,omitempty"`
	ErrAt  int64             `json:"errAt,omitempty"`
	Sites  []rjSite          `json:"sites"`
	Hist   map[string][]rjPt `json:"hist,omitempty"`   // ประวัติ 24 ชม. ต่อโครงการ (แอปเก็บเอง)
	Events []rjEv            `json:"events,omitempty"` // หลุด / กลับมา (แอปเก็บเอง)
}

type rjPt struct {
	At  int64 `json:"at"`
	C   int   `json:"c"`  // เครื่องที่ต่อ
	Rx  int64 `json:"rx"` // รวมดาวน์โหลดตอนนั้น (byte/s)
	Tx  int64 `json:"tx"`
	On  int   `json:"on"`  // อุปกรณ์ออนไลน์
	All int   `json:"all"` // อุปกรณ์ทั้งหมด
}

type rjEv struct {
	At   int64  `json:"at"`
	Site int64  `json:"site"`
	SN   string `json:"sn"`
	Dev  string `json:"dev"`
	Kind string `json:"kind"` // down / up
	Note string `json:"note,omitempty"`
}

// ต่อประวัติ + หาเหตุการณ์จากรอบก่อน (เรียกขณะถือ rjMu)
func rjTrack(prev rjSnap, sites []rjSite, now int64) (map[string][]rjPt, []rjEv) {
	hist := map[string][]rjPt{}
	for k, v := range prev.Hist {
		hist[k] = v
	}
	evs := append([]rjEv{}, prev.Events...)
	old := map[string]bool{}
	seen := map[string]bool{}
	for _, s := range prev.Sites {
		for _, d := range s.Devices {
			old[d.SN] = d.Online
			seen[d.SN] = true
		}
	}
	for _, s := range sites {
		p := rjPt{At: now, C: len(s.Clients), All: len(s.Devices)}
		for _, c := range s.Clients {
			p.Rx += c.DownRate
			p.Tx += c.UpRate
		}
		for _, d := range s.Devices {
			if d.Online {
				p.On++
			}
			if !seen[d.SN] || old[d.SN] == d.Online {
				continue
			}
			e := rjEv{At: now, Site: s.ID, SN: d.SN, Dev: d.Name, Kind: "down"}
			if d.Online {
				e.Kind = "up"
				for i := len(evs) - 1; i >= 0; i-- {
					if evs[i].SN == d.SN && evs[i].Kind == "down" {
						e.Note = fmt.Sprint((now - evs[i].At) / 1000)
						break
					}
				}
			}
			evs = append(evs, e)
		}
		k := fmt.Sprint(s.ID)
		h := append(hist[k], p)
		cut := now - 24*3600*1000
		i := 0
		for i < len(h) && h[i].At < cut {
			i++
		}
		hist[k] = h[i:]
	}
	cut := now - 7*24*3600*1000
	i := 0
	for i < len(evs) && (evs[i].At < cut || len(evs)-i > 400) {
		i++
	}
	return hist, evs[i:]
}

var (
	rjMu     sync.Mutex
	rjSnapV  rjSnap
	rjToken  string
	rjGroups []struct {
		ID   int64
		Name string
	}
	rjGroupAt time.Time
	rjPause   time.Time
	rjKick    = make(chan struct{}, 1)
	rjHTTP    = &http.Client{Timeout: 25 * time.Second}
)

const rjFixedToken = "d63dss0a81e4415a889ac5b78fsc904a" // ค่าคงที่ตามเอกสาร Ruijie (ไม่ใช่ความลับ)

func rjPath() string { return filepath.Join(filepath.Dir(cfgPath()), "ruijie.json") }

func rjCfg() ruijieCfg {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	c := cfg.Ruijie
	if c.URL == "" {
		c.URL = "https://cloud-as.ruijienetworks.com"
	}
	return c
}

var errRjToken = errors.New("token หมดอายุ")

// rjCall เรียก API แล้วแปลงผล · code 4 = token หมดอายุ
// เว้นระยะระหว่างคำขอ (Ruijie จำกัด 20 ครั้ง/วินาที)
var (
	rjThMu   sync.Mutex
	rjThLast time.Time
)

func rjCall(c ruijieCfg, method, path string, q url.Values, body any, out any) error {
	rjThMu.Lock()
	if w := 150*time.Millisecond - time.Since(rjThLast); w > 0 {
		time.Sleep(w)
	}
	rjThLast = time.Now()
	rjThMu.Unlock()
	u := strings.TrimSuffix(c.URL, "/") + path
	if q != nil {
		u += "?" + q.Encode()
	}
	res, b, err := omDo(rjHTTP, method, u, nil, body)
	if err != nil {
		if ue, ok := err.(*url.Error); ok { // ไม่ใส่ URL (มี token) ลงในข้อความ
			err = ue.Err
		}
		return fmt.Errorf("ต่อ Ruijie Cloud ไม่ได้: %v", err)
	}
	tb := bytes.TrimSpace(b)
	if len(tb) == 0 || (tb[0] != '{' && tb[0] != '[') {
		snip := strings.Join(strings.Fields(regexp.MustCompile(`<[^>]*>`).ReplaceAllString(string(b), " ")), " ")
		snip = regexp.MustCompile(`[A-Za-z0-9]{20,}`).ReplaceAllString(snip, "…") // ไม่ให้ token หลุดมาในข้อความ
		if len([]rune(snip)) > 80 {
			snip = string([]rune(snip)[:80]) + "…"
		}
		where := path
		if res != nil && res.Request != nil && res.Request.URL != nil && res.Request.URL.Path != path {
			where += " → " + res.Request.URL.Host + res.Request.URL.Path // ถูกส่งต่อ (redirect) ไปหน้าอื่น
		}
		return fmt.Errorf("Ruijie ตอบกลับไม่ใช่ JSON ที่ %s (HTTP %d) %s", where, res.StatusCode, snip)
	}
	var head map[string]json.RawMessage
	if tb[0] == '{' && json.Unmarshal(tb, &head) == nil {
		code, has := 0, false
		if raw, ok := head["code"]; ok {
			s := strings.Trim(string(raw), `" `)
			if n, e := strconv.Atoi(s); e == nil {
				code, has = n, true
			}
		}
		msg := ""
		if raw, ok := head["msg"]; ok {
			json.Unmarshal(raw, &msg)
		}
		if has && (code == 3 || code == 4) { // 3 = token ไม่ถูกต้อง, 4 = หมดอายุ
			return errRjToken
		}
		if has && code != 0 {
			return fmt.Errorf("Ruijie: %s (%d)", strings.TrimSpace(msg), code)
		}
	}
	if out != nil {
		if err := json.Unmarshal(tb, out); err != nil {
			return fmt.Errorf("อ่านข้อมูลจาก %s ไม่ได้: %v", path, err)
		}
		return nil
	}
	return nil
}

func rjGetToken(c ruijieCfg) (string, error) {
	var r struct {
		AccessToken string `json:"accessToken"`
	}
	err := rjCall(c, http.MethodPost, "/service/api/oauth20/client/access_token", url.Values{"token": {rjFixedToken}}, map[string]string{"appid": c.AppID, "secret": c.Secret}, &r)
	if err == errRjToken || (err == nil && r.AccessToken == "") {
		return "", errors.New("App ID หรือ Secret ไม่ถูกต้อง")
	}
	if err != nil && strings.HasPrefix(err.Error(), "Ruijie:") {
		return "", errors.New("App ID หรือ Secret ไม่ถูกต้อง · " + strings.TrimPrefix(err.Error(), "Ruijie: "))
	}
	if err != nil {
		return "", err
	}
	return r.AccessToken, nil
}

// อ่านค่าแบบยืดหยุ่น (Ruijie บางช่องส่งเป็นตัวเลขหรือข้อความสลับกัน)
func rjStr(v any) string {
	switch x := v.(type) {
	case string:
		return x
	case float64:
		return strconv.FormatFloat(x, 'f', -1, 64)
	case bool:
		return strconv.FormatBool(x)
	}
	return ""
}
func rjNum(v any) int64 {
	switch x := v.(type) {
	case float64:
		return int64(x)
	case string:
		n, _ := strconv.ParseFloat(strings.TrimSpace(x), 64)
		return int64(n)
	}
	return 0
}
func rjWalk(v any, out *[]struct {
	ID   int64
	Name string
}) {
	switch x := v.(type) {
	case []any:
		for _, e := range x {
			rjWalk(e, out)
		}
	case map[string]any:
		if strings.EqualFold(rjStr(x["type"]), "BUILDING") {
			*out = append(*out, struct {
				ID   int64
				Name string
			}{rjNum(x["groupId"]), rjStr(x["name"])})
		}
		rjWalk(x["subGroups"], out)
	}
}

// จำวิธีถามรายชื่ออุปกรณ์ที่บัญชีนี้รองรับ ("none" = ไม่รองรับ ลองใหม่ทุก 6 ชม.)
var (
	rjModeMu sync.Mutex
	rjModes  = map[string]string{}
	rjModeAt = map[string]time.Time{}
)

func rjModeGet(k string) string {
	rjModeMu.Lock()
	defer rjModeMu.Unlock()
	if rjModes[k] == "none" && time.Since(rjModeAt[k]) > 6*time.Hour {
		return ""
	}
	return rjModes[k]
}
func rjModeSet(k, v string) {
	rjModeMu.Lock()
	rjModes[k], rjModeAt[k] = v, time.Now()
	rjModeMu.Unlock()
}

// แยกประเภทจากข้อมูลอุปกรณ์ (ใช้ตอนขอรายชื่อแบบรวม)
func rjClassify(d map[string]any) string {
	s := strings.ToUpper(rjStr(d["commonType"]) + " " + rjStr(d["productType"]) + " " + rjStr(d["productClass"]))
	switch {
	case strings.Contains(s, "SWITCH") || strings.Contains(s, "ESW") || strings.Contains(s, "NBS") || strings.Contains(s, " ES") || strings.Contains(s, "-ES") || strings.HasPrefix(s, "ES"):
		return "switch"
	case strings.Contains(s, "EGW") || strings.Contains(s, "GATEWAY") || strings.Contains(s, "ROUTER") || strings.Contains(s, " EG") || strings.Contains(s, "RG-EG") || strings.Contains(s, "EW"):
		return "gateway"
	case strings.Contains(s, "AP"):
		return "ap"
	}
	return "gateway"
}

func rjType(t string) string {
	switch strings.ToUpper(t) {
	case "AP":
		return "ap"
	case "SWITCH":
		return "switch"
	default:
		return "gateway"
	}
}

func rjMAC(m string) string { // 5869.6ce9.100e → 58-69-6C-E9-10-0E
	h := strings.ToUpper(regexp.MustCompile(`[^0-9A-Fa-f]`).ReplaceAllString(m, ""))
	if len(h) != 12 {
		return strings.ToUpper(m)
	}
	return h[0:2] + "-" + h[2:4] + "-" + h[4:6] + "-" + h[6:8] + "-" + h[8:10] + "-" + h[10:12]
}

func rjFetchSite(c ruijieCfg, tok string, id int64, name string) (rjSite, error) {
	s := rjSite{ID: id, Name: name, Devices: []rjDev{}, Clients: []rjClient{}}
	var bad []string // ประเภทที่ดึงไม่ได้ — ข้ามไป ไม่ให้ทั้งโครงการพัง
	var lastErr error
	seen := map[string]int{}
	add := func(d map[string]any, ty string, typed bool) {
		sn, model, lip, cip := rjStr(d["serialNumber"]), rjStr(d["productClass"]), rjStr(d["localIp"]), rjStr(d["cpeIp"])
		if sn == "" {
			return
		}
		nm := rjStr(d["aliasName"])
		if nm == "" {
			nm = rjStr(d["name"])
		}
		if nm == "" {
			nm = model + " " + sn
		}
		wan := ""
		if cip != lip {
			wan = cip
		}
		dv := rjDev{SN: sn, Name: nm, Model: model, Type: ty, Online: strings.EqualFold(rjStr(d["onlineStatus"]), "ON"),
			IP: lip, WanIP: wan, MAC: rjMAC(rjStr(d["mac"])), FW: rjStr(d["softwareVersion"]), LastSeen: rjNum(d["lastOnline"])}
		if i, ok := seen[sn]; ok { // มีจากรายชื่อรวมแล้ว: ใช้ประเภทจากการถามแยก ข้อมูลอื่นเก็บของเดิม
			if typed {
				s.Devices[i].Type = ty
			}
			return
		}
		seen[sn] = len(s.Devices)
		s.Devices = append(s.Devices, dv)
	}
	// 1) ขอทุกประเภทในครั้งเดียว (ได้เราเตอร์/Gateway ด้วย) — ถ้าบัญชีไม่รองรับ จำไว้ ไม่เรียกซ้ำ
	allOK := false
	if rjModeGet("all") != "none" {
		var r struct {
			DeviceList []map[string]any `json:"deviceList"`
		}
		q := url.Values{"access_token": {tok}, "group_id": {fmt.Sprint(id)}, "page": {"0"}, "per_page": {"200"}}
		if err := rjCall(c, http.MethodGet, "/service/api/maint/devices", q, nil, &r); err != nil {
			if err == errRjToken {
				return s, err
			}
			if strings.Contains(err.Error(), "HTTP 404") {
				rjModeSet("all", "none")
			}
		} else {
			rjModeSet("all", "plain")
			allOK = true
			for _, d := range r.DeviceList {
				add(d, rjClassify(d), false)
			}
		}
	}
	// 2) แยกตามประเภท (AP, Switch และ Gateway ถ้าข้อ 1 ใช้ไม่ได้) — จำว่าบัญชีนี้ใช้ common_type หรือรหัสรุ่น
	for _, t := range []struct{ ct, alt string }{{"AP", "AP"}, {"Switch", "ESW"}, {"Gateway", "EGW"}} {
		if t.ct == "Gateway" && allOK {
			continue
		}
		mode := rjModeGet(t.ct)
		if mode == "none" {
			continue
		}
		var r struct {
			DeviceList []map[string]any `json:"deviceList"`
		}
		try := func(m string) error {
			q := url.Values{"access_token": {tok}, "group_id": {fmt.Sprint(id)}, "page": {"0"}, "per_page": {"200"}}
			if m == "product" {
				q.Set("product_type", t.alt)
			} else {
				q.Set("common_type", t.ct)
			}
			r.DeviceList = nil
			return rjCall(c, http.MethodGet, "/service/api/maint/devices", q, nil, &r)
		}
		var err error
		if mode != "" {
			err = try(mode)
		} else if err = try("common"); err == nil {
			rjModeSet(t.ct, "common")
		} else if err != errRjToken {
			if err2 := try("product"); err2 == nil {
				err = nil
				rjModeSet(t.ct, "product")
			} else if strings.Contains(err.Error(), "HTTP 404") && strings.Contains(err2.Error(), "HTTP 404") {
				rjModeSet(t.ct, "none")
			}
		}
		if err == errRjToken {
			return s, err
		}
		if err != nil {
			if t.ct != "Gateway" {
				bad, lastErr = append(bad, t.ct), err
			}
			continue
		}
		for _, d := range r.DeviceList {
			add(d, rjType(t.ct), true)
		}
	}
	if len(s.Devices) == 0 && lastErr != nil {
		return s, fmt.Errorf("ดึงรายการอุปกรณ์ไม่ได้: %v", lastErr)
	}
	if len(bad) > 0 {
		s.Err = "ดึงอุปกรณ์ประเภท " + strings.Join(bad, ", ") + " ไม่ได้: " + lastErr.Error()
	}
	if tp, err := rjGetTopo(c, tok, id); err == errRjToken {
		return s, err
	} else {
		s.Topo = tp
	}
	var sns []string
	for _, d := range s.Devices {
		if d.Type != "ap" {
			sns = append(sns, d.SN)
		}
	}
	if pm, err := rjGetPorts(c, tok, id, sns); err == errRjToken {
		return s, err
	} else {
		s.Ports = pm
	}
	var cr struct {
		List []map[string]any `json:"list"`
	}
	q := url.Values{"access_token": {tok}, "group_id": {fmt.Sprint(id)}, "page_index": {"1"}, "page_size": {"500"}}
	if err := rjCall(c, http.MethodGet, "/service/api/open/v1/dev/user/current-user", q, nil, &cr); err != nil {
		if s.Err != "" {
			s.Err += " · "
		}
		s.Err += "ดึงรายชื่อเครื่องที่ต่อไม่ได้: " + err.Error()
		if err == errRjToken {
			return s, err
		}
	}
	cnt := map[string]int{}
	for _, x := range cr.List {
		nm := strings.TrimSpace(rjStr(x["userName"]))
		if nm == "" {
			nm = strings.TrimSpace(rjStr(x["staModel"]))
		}
		if nm == "" {
			nm = rjMAC(rjStr(x["mac"]))
		}
		dev := rjStr(x["linkedDevice"])
		wifi := !strings.EqualFold(rjStr(x["connectType"]), "wired")
		s.Clients = append(s.Clients, rjClient{MAC: rjMAC(rjStr(x["mac"])), IP: rjStr(x["ip"]), Name: nm, DevSN: dev, DevName: rjStr(x["deviceName"]), Wifi: wifi, SSID: rjStr(x["ssid"]), Band: rjStr(x["band"]), RSSI: int(rjNum(x["rssi"])),
			Up: rjNum(x["flowUp"]), Down: rjNum(x["flowDown"]), UpRate: rjNum(x["upRate"]), DownRate: rjNum(x["downRate"]), Since: rjNum(x["onlineTime"]), Kind: rjStr(x["staCategoryName"])})
		cnt[dev]++
	}
	for i := range s.Devices {
		s.Devices[i].Clients = cnt[s.Devices[i].SN]
	}
	sort.SliceStable(s.Devices, func(i, j int) bool {
		if s.Devices[i].Online != s.Devices[j].Online {
			return !s.Devices[i].Online
		}
		return s.Devices[i].Name < s.Devices[j].Name
	})
	return s, nil
}

func rjRound(force bool) {
	c := rjCfg()
	if c.AppID == "" || c.Secret == "" {
		return
	}
	rjMu.Lock()
	if !force && time.Now().Before(rjPause) {
		rjMu.Unlock()
		return
	}
	tok := rjToken
	groups, gat := rjGroups, rjGroupAt
	rjMu.Unlock()
	fail := func(err error) {
		rjMu.Lock()
		rjSnapV.Err, rjSnapV.ErrAt = err.Error(), nowMs()
		rjPause = time.Now().Add(15 * time.Minute)
		if strings.Contains(err.Error(), "ไม่ถูกต้อง") {
			rjPause = time.Now().Add(24 * 365 * time.Hour)
			rjToken = ""
		}
		rjMu.Unlock()
	}
	var err error
	for try := 0; try < 2; try++ {
		if tok == "" {
			if tok, err = rjGetToken(c); err != nil {
				fail(err)
				return
			}
		}
		if groups == nil || time.Since(gat) > time.Hour {
			var tr map[string]any
			if err = rjCall(c, http.MethodGet, "/service/api/group/single/tree", url.Values{"depth": {"BUILDING"}, "access_token": {tok}}, nil, &tr); err == nil {
				groups = nil
				rjWalk(tr["groups"], &groups)
				if groups == nil {
					rjWalk(tr["data"], &groups)
				}
				gat = time.Now()
			}
		}
		var sites []rjSite
		if err == nil {
			for _, g := range groups {
				var s rjSite
				if s, err = rjFetchSite(c, tok, g.ID, g.Name); err != nil {
					break
				}
				sites = append(sites, s)
			}
		}
		if err == errRjToken {
			tok = ""
			continue
		}
		if err != nil {
			fail(err)
			return
		}
		rjMu.Lock()
		rjToken, rjGroups, rjGroupAt, rjPause = tok, groups, gat, time.Time{}
		now := nowMs()
		hist, evs := rjTrack(rjSnapV, sites, now)
		rjSnapV = rjSnap{At: now, Sites: sites, Hist: hist, Events: evs}
		b, _ := json.Marshal(rjSnapV)
		os.WriteFile(rjPath(), b, 0o600)
		rjMu.Unlock()
		return
	}
	fail(errors.New("token หมดอายุซ้ำ"))
}

func rjLoop() {
	rjMu.Lock()
	if b, err := os.ReadFile(rjPath()); err == nil {
		json.Unmarshal(b, &rjSnapV)
	}
	rjMu.Unlock()
	for {
		rjRound(false)
		select {
		case <-rjKick:
			rjRound(true)
		case <-time.After(3 * time.Minute):
		}
	}
}

// รายละเอียดอุปกรณ์ตัวเดียว (เรียกตอนกดดูเท่านั้น ไม่กินโควตามาก)
type rjPart struct {
	OK   bool   `json:"ok"`
	Err  string `json:"err,omitempty"`
	Data any    `json:"data,omitempty"`
}

func rjDevDetail(sn string, gid int64) map[string]rjPart {
	c := rjCfg()
	out := map[string]rjPart{}
	rjMu.Lock()
	tok := rjToken
	rjMu.Unlock()
	if tok == "" {
		t, err := rjGetToken(c)
		if err != nil {
			out["token"] = rjPart{Err: err.Error()}
			return out
		}
		tok = t
		rjMu.Lock()
		rjToken = tok
		rjMu.Unlock()
	}
	do := func(key, method, path string, q url.Values, body any, pick func(map[string]any) any) {
		q.Set("access_token", tok)
		var r map[string]any
		if err := rjCall(c, method, path, q, body, &r); err != nil {
			out[key] = rjPart{Err: err.Error()}
			return
		}
		out[key] = rjPart{OK: true, Data: pick(r)}
	}
	do("cpu", http.MethodGet, "/logbizagent/logbiz/api/sys/current_performance", url.Values{"sn": {sn}}, nil, func(r map[string]any) any { return r["data"] })
	do("logs", http.MethodGet, "/service/api/apmgt/apinfo/"+url.PathEscape(sn)+"/devicemgtlogs", url.Values{"group_id": {fmt.Sprint(gid)}, "days": {"7"}, "page": {"1"}, "per_page": {"20"}}, nil, func(r map[string]any) any {
		if d, ok := r["data"].(map[string]any); ok {
			return d["list"]
		}
		return r["list"]
	})
	now := nowMs()
	do("flow", http.MethodPost, "/logbizagent/logbiz/api/flow/show/hour", url.Values{}, map[string]any{"sn": sn, "startDate": now - 24*3600*1000, "endDate": now}, func(r map[string]any) any {
		for _, k := range []string{"list", "data", "flowList"} {
			if v, ok := r[k]; ok {
				return v
			}
		}
		return nil
	})
	return out
}

// ทดสอบหาทางดึง Switch/Gateway (ใช้ตอนกดปุ่มทดสอบเท่านั้น)
func rjProbeSwitch(sites []rjSite) []string {
	c := rjCfg()
	rjMu.Lock()
	tok := rjToken
	rjMu.Unlock()
	if tok == "" {
		t, err := rjGetToken(c)
		if err != nil {
			return []string{"Switch: ขอ token ไม่ได้ (" + err.Error() + ")"}
		}
		tok = t
	}
	var out []string
	swSN := ""
	if len(sites) > 0 {
		var ok, bad []string
		for _, pt := range []string{"ESW", "NBS", "Switch", "EGW", "EG", "Gateway"} {
			var r struct {
				DeviceList []map[string]any `json:"deviceList"`
			}
			q := url.Values{"access_token": {tok}, "product_type": {pt}, "group_id": {fmt.Sprint(sites[0].ID)}, "page": {"0"}, "per_page": {"50"}}
			if err := rjCall(c, http.MethodGet, "/service/api/maint/devices", q, nil, &r); err != nil {
				e := err.Error()
				if strings.Contains(e, "HTTP 404") {
					e = "404"
				}
				bad = append(bad, pt+" ✗("+e+")")
				continue
			}
			kinds := map[string]bool{}
			for _, d := range r.DeviceList {
				kinds[rjStr(d["productClass"])] = true
			}
			var ks []string
			for k := range kinds {
				ks = append(ks, k)
			}
			sort.Strings(ks)
			ok = append(ok, fmt.Sprintf("%s ✓ %d ตัว %s", pt, len(r.DeviceList), strings.Join(ks, ",")))
			if pt == "ESW" && len(r.DeviceList) > 0 && len(swSN) == 0 {
				swSN = rjStr(r.DeviceList[0]["serialNumber"])
			}
		}
		out = append(out, "ทาง 1 (รหัสรุ่น): "+strings.Join(append(ok, bad...), " · "))
	}
	for _, st := range sites {
		var r struct {
			DeviceList []map[string]any `json:"deviceList"`
		}
		q := url.Values{"access_token": {tok}, "group_id": {fmt.Sprint(st.ID)}, "page": {"0"}, "per_page": {"200"}}
		if err := rjCall(c, http.MethodGet, "/service/api/maint/devices", q, nil, &r); err != nil {
			out = append(out, "รวมทุกประเภท "+strings.TrimSpace(st.Name)+": ✗("+err.Error()+")")
			continue
		}
		cnt := map[string]int{}
		var gw []string
		for _, d := range r.DeviceList {
			ty := rjClassify(d)
			cnt[ty]++
			if ty == "gateway" {
				gw = append(gw, rjStr(d["productClass"]))
			}
		}
		out = append(out, fmt.Sprintf("รวมทุกประเภท %s: ✓ %d ตัว (AP %d · Switch %d · เราเตอร์ %d %s)", strings.TrimSpace(st.Name), len(r.DeviceList), cnt["ap"], cnt["switch"], cnt["gateway"], strings.Join(gw, ",")))
	}
	for _, st := range sites {
		var r map[string]any
		line := "ผังจริง " + strings.TrimSpace(st.Name) + ": "
		if err := rjCall(c, http.MethodGet, "/service/api/topology/info/"+fmt.Sprint(st.ID), url.Values{"access_token": {tok}, "with_wired_terminal": {"false"}}, nil, &r); err != nil {
			line += "✗(" + err.Error() + ")"
		} else if d, ok := r["data"].(map[string]any); ok {
			n := rjParseNode(d)
			cnt := 0
			var walk func(x rjNode)
			walk = func(x rjNode) {
				cnt++
				for _, k := range x.Kids {
					walk(k)
				}
			}
			walk(n)
			line += fmt.Sprintf("✓ %d จุด", cnt-1)
		} else {
			line += "✗(ไม่มีข้อมูล)"
		}
		var sns []string
		for _, d := range st.Devices {
			if d.Type != "ap" {
				sns = append(sns, d.SN)
			}
		}
		if len(sns) > 0 {
			var p map[string]any
			if err := rjCall(c, http.MethodPost, "/service/api/maint/devices/port", url.Values{"access_token": {tok}}, map[string]any{"snList": sns}, &p); err != nil {
				line += " · พอร์ตรวม ✗(" + err.Error() + ")"
			} else if pm, ok := p["portMap"].(map[string]any); ok {
				line += fmt.Sprintf(" · พอร์ตรวม ✓ %d เครื่อง", len(pm))
			} else {
				line += " · พอร์ตรวม ✗(ไม่มีข้อมูล)"
			}
		}
		out = append(out, line)
	}
	known := map[string]bool{}
	for _, s := range sites {
		for _, d := range s.Devices {
			known[d.SN] = true
		}
	}
	var sns []string
	seen := map[string]bool{}
	for _, s := range sites {
		for _, cl := range s.Clients {
			if cl.DevSN != "" && !known[cl.DevSN] && !seen[cl.DevSN] && len(sns) < 3 {
				seen[cl.DevSN] = true
				sns = append(sns, cl.DevSN)
			}
		}
	}
	if swSN != "" && !seen[swSN] {
		sns = append([]string{swSN}, sns...)
	}
	if len(sns) == 0 {
		return append(out, "ทาง 2 (จากเครื่องที่เสียบสาย): ไม่พบเลข Switch/Gateway ในรายชื่อเครื่องที่ต่อ")
	}
	for _, sn := range sns {
		line := "ลองเลข " + sn + ": "
		var d map[string]any
		if err := rjCall(c, http.MethodGet, "/service/api/device/"+url.PathEscape(sn), url.Values{"access_token": {tok}}, nil, &d); err != nil {
			line += "สถานะ ✗(" + err.Error() + ")"
		} else {
			line += "สถานะ ✓ " + rjStr(d["productClass"]) + " " + rjStr(d["onlineStatus"])
		}
		var p map[string]any
		if err := rjCall(c, http.MethodGet, "/service/api/conf/switch/device/"+url.PathEscape(sn)+"/ports", url.Values{"access_token": {tok}, "page_size": {"60"}, "page_index": {"1"}}, nil, &p); err != nil {
			line += " · พอร์ต Switch ✗(" + err.Error() + ")"
		} else {
			n := 0
			for _, k := range []string{"list", "data", "portList"} {
				if a, ok := p[k].([]any); ok {
					n = len(a)
				} else if m, ok := p[k].(map[string]any); ok {
					if a, ok := m["list"].([]any); ok {
						n = len(a)
					}
				}
			}
			line += fmt.Sprintf(" · พอร์ต Switch ✓ %d พอร์ต", n)
		}
		var gi map[string]any
		if err := rjCall(c, http.MethodGet, "/service/api/gateway/intf/info/"+url.PathEscape(sn), url.Values{"access_token": {tok}}, nil, &gi); err != nil {
			line += " · พอร์ต Gateway ✗"
		} else {
			line += " · พอร์ต Gateway ✓"
		}
		out = append(out, line)
	}
	return out
}

var rjURLRe = regexp.MustCompile(`^https://[a-z0-9.-]+\.ruijienetworks\.com$`)

// GET → ข้อมูลล่าสุด · POST {url,appid,secret} ตรวจกับ Ruijie แล้วบันทึก · {refresh:true} · {clear:true}
func apiRuijie(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost {
		var b struct {
			URL, AppID, Secret string
			Refresh, Clear     bool
			Dev                string
			Group              int64
			Probe              bool
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		switch {
		case b.Dev != "":
			writeJSON(w, rjDevDetail(b.Dev, b.Group))
			return
		case b.Probe:
			rjMu.Lock()
			sites := rjSnapV.Sites
			rjMu.Unlock()
			for _, s := range sites {
				for _, d := range s.Devices {
					if d.Online {
						res := rjDevDetail(d.SN, s.ID)
						lab := map[string]string{"cpu": "CPU/RAM", "logs": "เหตุการณ์", "flow": "กราฟ 24 ชม."}
						var parts []string
						for _, k := range []string{"cpu", "logs", "flow", "token"} {
							p, ok := res[k]
							if !ok {
								continue
							}
							if p.OK {
								parts = append(parts, lab[k]+" ✓")
							} else {
								parts = append(parts, lab[k]+" ✗ ("+p.Err+")")
							}
						}
						lines := append([]string{"AP " + d.Name + ": " + strings.Join(parts, " · ")}, rjProbeSwitch(sites)...)
						writeJSON(w, map[string]any{"probe": strings.Join(lines, "\n"), "raw": res})
						return
					}
				}
			}
			fail(w, "ยังไม่มีอุปกรณ์ออนไลน์ให้ทดสอบ")
			return
		case b.Clear:
			cfgMu.Lock()
			cfg.Ruijie = ruijieCfg{}
			saveCfg()
			cfgMu.Unlock()
			rjMu.Lock()
			rjToken, rjGroups, rjSnapV = "", nil, rjSnap{}
			os.Remove(rjPath())
			rjMu.Unlock()
		case b.Refresh:
			rjRound(true)
		default:
			u := strings.TrimSuffix(strings.TrimSpace(b.URL), "/")
			if u == "" {
				u = "https://cloud-as.ruijienetworks.com"
			}
			if !rjURLRe.MatchString(u) && os.Getenv("REMOTEDESK_RJTEST") != "1" {
				fail(w, "ที่อยู่ Ruijie Cloud ไม่ถูกต้อง")
				return
			}
			old := rjCfg()
			nc := ruijieCfg{URL: u, AppID: strings.TrimSpace(b.AppID), Secret: strings.TrimSpace(b.Secret)}
			if nc.Secret == "" && nc.AppID == old.AppID {
				nc.Secret = old.Secret
			}
			if nc.AppID == "" || nc.Secret == "" {
				fail(w, "ใส่ App ID และ Secret")
				return
			}
			tok, err := rjGetToken(nc)
			if err != nil {
				fail(w, err.Error())
				return
			}
			cfgMu.Lock()
			cfg.Ruijie = nc
			saveCfg()
			cfgMu.Unlock()
			rjMu.Lock()
			rjToken, rjGroups, rjPause = tok, nil, time.Time{}
			rjModeMu.Lock()
			rjModes = map[string]string{}
			rjModeMu.Unlock()
			rjCMu.Lock()
			rjTopoC, rjPortC = map[int64]rjCacheT{}, map[int64]rjCacheT{}
			rjCMu.Unlock()
			rjMu.Unlock()
			rjRound(true)
		}
	}
	c := rjCfg()
	rjMu.Lock()
	snap := rjSnapV
	rjMu.Unlock()
	writeJSON(w, map[string]any{"url": c.URL, "appid": c.AppID, "hasSecret": c.Secret != "", "snap": snap})
}
