package main

// Monitor เครือข่าย Omada (แผนฟรี Essentials ไม่มี Open API)
// ล็อกอินด้วย TP-Link ID แบบเดียวกับหน้าเว็บ Omada แล้วอ่านผัง/อุปกรณ์ (อ่านอย่างเดียว ไม่แก้ค่า)
// shortcut: ใช้ API ภายในของเว็บ Omada — ถ้า TP-Link เปลี่ยนเว็บอาจพัง; อัปเกรดเป็น Standard แล้วเปลี่ยนไปใช้ Open API

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

type omadaCfg struct {
	Email    string            `json:"email,omitempty"`
	Password string            `json:"password,omitempty"` // เก็บในไฟล์ตั้งค่าของผู้ใช้เท่านั้น ไม่ส่งกลับหน้าเว็บ
	Ctrl     string            `json:"ctrl,omitempty"`     // https://aps1-api-omada-essential-controller.tplinkcloud.com/<omadacId>
	NoDown   bool              `json:"noDown,omitempty"`   // ปิดแจ้ง LINE เมื่ออุปกรณ์หลุด/กลับมา
	NoNew    bool              `json:"noNew,omitempty"`    // ปิดแจ้งเครื่องแปลกหน้า
	NoMorn   bool              `json:"noMorn,omitempty"`   // ปิดสรุปทุกเช้า
	NoNet    bool              `json:"noNet,omitempty"`    // ปิดแจ้งเน็ตโรงเรียนหลุด
	Names    map[string]string `json:"names,omitempty"`    // MAC → ชื่อเล่นที่ตั้งเองในแอป
}

type omadaDev struct {
	Name     string       `json:"name"`
	IP       string       `json:"ip"`
	MAC      string       `json:"mac"`
	Type     string       `json:"type"` // switch | ap | gateway
	Model    string       `json:"model"`
	Online   bool         `json:"online"`
	Clients  int          `json:"clients"`
	CPU      int          `json:"cpu"`
	Mem      int          `json:"mem"`
	Uptime   string       `json:"uptime,omitempty"`
	FW       string       `json:"fw,omitempty"`
	LastSeen int64        `json:"lastSeen,omitempty"`
	Upgrade  bool         `json:"upgrade,omitempty"`
	UpPort   string       `json:"upPort,omitempty"`  // พอร์ตของตัวบนที่เสียบอุปกรณ์นี้
	UpOwn    string       `json:"upOwn,omitempty"`   // พอร์ตของอุปกรณ์นี้เองที่ใช้ต่อขึ้น (เช่น SFP)
	UpSpeed  int          `json:"upSpeed,omitempty"` // Mbps
	Ports    []omadaPort  `json:"ports,omitempty"`
	Radios   []omadaRadio `json:"radios,omitempty"`
	PoEW     float64      `json:"poeW,omitempty"`
}

type omadaPort struct {
	Port   int     `json:"port"`
	Name   string  `json:"name,omitempty"`
	Up     bool    `json:"up"`
	Speed  int     `json:"speed"` // Mbps
	PoE    float64 `json:"poe,omitempty"`
	RxRate int64   `json:"rxRate,omitempty"`
	TxRate int64   `json:"txRate,omitempty"`
	Rx     int64   `json:"rx,omitempty"`
	Tx     int64   `json:"tx,omitempty"`
	Peer   string  `json:"peer,omitempty"` // เครื่อง/อุปกรณ์ที่ต่ออยู่
}

type omadaRadio struct {
	Band  string `json:"band"`
	Ch    int    `json:"ch"`
	Width string `json:"width,omitempty"`
	Power int    `json:"power"`
	On    bool   `json:"on"`
}

type omadaClient struct {
	Name     string `json:"name"`
	IP       string `json:"ip,omitempty"`
	MAC      string `json:"mac"`
	Wireless bool   `json:"wifi"`
	Via      string `json:"via"` // ชื่อ AP / Switch
	Port     int    `json:"port,omitempty"`
	SSID     string `json:"ssid,omitempty"`
	RSSI     int    `json:"rssi,omitempty"`
	Ch       int    `json:"ch,omitempty"`
	Rate     int    `json:"rate,omitempty"` // Mbps
	Down     int64  `json:"down"`
	Up       int64  `json:"up"`
	Uptime   int64  `json:"uptime"`
	Kind     string `json:"kind,omitempty"`
	DRate    int64  `json:"dRate,omitempty"` // bytes/s ตอนนี้ (คำนวณจากรอบก่อน)
	URate    int64  `json:"uRate,omitempty"`
}

type omadaNode struct {
	MAC      string       `json:"mac"`
	Port     string       `json:"port,omitempty"`
	Speed    int          `json:"speed,omitempty"`
	Rx       int64        `json:"rx,omitempty"`
	Tx       int64        `json:"tx,omitempty"`
	Children []*omadaNode `json:"kids,omitempty"`
}

type omadaSite struct {
	ID      string        `json:"id"`
	Name    string        `json:"name"`
	Devices []omadaDev    `json:"devices"`
	Tree    []*omadaNode  `json:"tree"`
	Clients []omadaClient `json:"clients"`
	Ports   [2]int        `json:"ports"` // ใช้ / ทั้งหมด
	PoEW    float64       `json:"poeW"`
	ChUtil  int           `json:"chUtil"`
	Wan     [2]int64      `json:"wan"` // อัตราข้อมูลที่พอร์ตต่อเราเตอร์ (ลง, ขึ้น) bytes/s ประมาณ
}

type omadaSnap struct {
	At    int64       `json:"at"`
	Sites []omadaSite `json:"sites"`
	Err   string      `json:"err,omitempty"`
	ErrAt int64       `json:"errAt,omitempty"`
}

var (
	omMu     sync.Mutex
	omSnap   omadaSnap
	omClient *http.Client
	omCsrf   string
	omPause  time.Time // หยุดลองล็อกอินชั่วคราวหลังล้มเหลว (กันบัญชีถูกล็อก)
	omKick   = make(chan struct{}, 1)
)

func omPath() string { return filepath.Join(filepath.Dir(cfgPath()), "omada.json") }

func omCfg() omadaCfg {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.Omada
}

func noRedirect(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }

func omDo(c *http.Client, method, u string, hdr map[string]string, body any) (*http.Response, []byte, error) {
	var rd io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		rd = bytes.NewReader(b)
	}
	req, err := http.NewRequest(method, u, rd)
	if err != nil {
		return nil, nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36")
	req.Header.Set("Accept", "application/json, text/plain, */*")
	if body != nil {
		req.Header.Set("Content-Type", "application/json;charset=UTF-8")
	}
	for k, v := range hdr {
		req.Header.Set(k, v)
	}
	res, err := c.Do(req)
	if err != nil {
		return nil, nil, err
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(res.Body, 8<<20))
	return res, b, nil
}

// ค่าใน URL ที่อยู่หลัง # (หน้าเว็บแบบ SPA) เช่น https://x/#/login?session_code=…
func fragQuery(loc string) url.Values {
	if i := strings.Index(loc, "?"); i >= 0 {
		q, _ := url.ParseQuery(loc[i+1:])
		return q
	}
	return url.Values{}
}

type omResp struct {
	ErrorCode int             `json:"errorCode"`
	Msg       string          `json:"msg"`
	Message   string          `json:"message"`
	Result    json.RawMessage `json:"result"`
}

func omParse(b []byte, v any) error {
	var r omResp
	if err := json.Unmarshal(b, &r); err != nil {
		return fmt.Errorf("ตอบกลับไม่ใช่ JSON")
	}
	if r.ErrorCode != 0 {
		if r.Msg == "" {
			r.Msg = r.Message
		}
		if r.Msg == "" {
			r.Msg = fmt.Sprint(r.ErrorCode)
		}
		return fmt.Errorf("%s (%d)", r.Msg, r.ErrorCode)
	}
	if v != nil && len(r.Result) > 0 {
		return json.Unmarshal(r.Result, v)
	}
	return nil
}

// ที่อยู่ API ของ cloud manager ตามที่หน้าเว็บคำนวณ (handleCloudHost)
func managerAPI(origin string) string {
	u, err := url.Parse(origin)
	if err != nil || !strings.HasSuffix(u.Host, ".tplinkcloud.com") {
		return "https://api-omada-cloud-manager.tplinkcloud.com"
	}
	h := strings.Replace(u.Host, "omada", "api-omada", 1)
	h = strings.Replace(h, "omada-cloud", "omada", 1)
	h = strings.Replace(h, "omada", "omada-cloud-manager", 1)
	return "https://" + h
}

// omLogin ล็อกอิน TP-Link ID → Omada cloud → ได้ cookie ที่ใช้กับ controller ได้
func omLogin(c omadaCfg) (*http.Client, string, error) {
	if c.Email == "" || c.Password == "" || c.Ctrl == "" {
		return nil, "", fmt.Errorf("ยังไม่ได้ตั้งค่า Omada")
	}
	jar, _ := cookiejar.New(nil)
	cl := &http.Client{Jar: jar, Timeout: 30 * time.Second, CheckRedirect: noRedirect}
	// 1) ขอหน้าล็อกอิน → ได้ session_code
	loc, sess := "https://omada.tplinkcloud.com/", ""
	for i := 0; i < 6 && sess == ""; i++ {
		res, _, err := omDo(cl, "GET", loc, nil, nil)
		if err != nil {
			return nil, "", fmt.Errorf("ต่อ Omada ไม่ได้: %v", err)
		}
		next := res.Header.Get("Location")
		if next == "" {
			break
		}
		if s := fragQuery(next).Get("session_code"); s != "" {
			sess = s
		}
		if nu, err := res.Request.URL.Parse(next); err == nil {
			loc = nu.String()
		}
	}
	if sess == "" {
		return nil, "", fmt.Errorf("ไม่พบหน้าล็อกอิน TP-Link ID (เว็บอาจเปลี่ยน)")
	}
	// 2) ล็อกอิน TP-Link ID
	_, b, err := omDo(cl, "POST", "https://h2api-id.tplinkcloud.com/api/v1/login", map[string]string{"session_code": sess},
		map[string]any{"email": c.Email, "password": c.Password, "terminalUUID": randHex(16), "privatePolicyChecked": true})
	if err != nil {
		return nil, "", err
	}
	var lr struct {
		ServiceURL     string `json:"serviceUrl"`
		RedirectParams string `json:"redirectParams"`
		RedirectURL    string `json:"redirectUrl"`
	}
	if err := omParse(b, &lr); err != nil {
		return nil, "", fmt.Errorf("ล็อกอิน TP-Link ID ไม่ผ่าน: %v", err)
	}
	next := lr.RedirectURL
	if next == "" {
		next = strings.TrimSuffix(lr.ServiceURL, "/") + "/oauth/authorize?" + lr.RedirectParams
	}
	// 3–4) ตามการ redirect จนได้ code แล้วแลกเป็น session ของ Omada (อาจมีรอบที่ 2 ไป portal ของภูมิภาค)
	for hop := 0; hop < 12; hop++ {
		if strings.Contains(next, "loginRedirect") {
			q := fragQuery(next)
			if q.Get("code") == "" {
				return nil, "", fmt.Errorf("ไม่ได้รหัสยืนยันจาก TP-Link ID")
			}
			u, _ := url.Parse(next)
			api := managerAPI(u.Scheme + "://" + u.Host)
			_, b, err := omDo(cl, "POST", api+"/api/v1/central/account/login-with-uid-code", map[string]string{"X-Requested-With": "XMLHttpRequest"},
				map[string]any{"code": q.Get("code"), "state": q.Get("state"), "uidServiceUrl": q.Get("serviceUrl"), "canary": q.Get("canary") != "false"})
			if err != nil {
				return nil, "", err
			}
			var cr struct {
				RedirectURL string `json:"redirectUrl"`
			}
			if err := omParse(b, &cr); err != nil {
				return nil, "", fmt.Errorf("เข้า Omada ไม่ผ่าน: %v", err)
			}
			if cr.RedirectURL == "" || !strings.Contains(cr.RedirectURL, "loginRedirect") {
				break // เข้าแล้ว
			}
			next = cr.RedirectURL
			continue
		}
		res, _, err := omDo(cl, "GET", next, nil, nil)
		if err != nil {
			return nil, "", err
		}
		l := res.Header.Get("Location")
		if l == "" {
			break
		}
		if nu, err := res.Request.URL.Parse(l); err == nil {
			next = nu.String()
		} else {
			next = l
		}
	}
	// 5) เปิด session ของ controller
	_, b, err = omDo(cl, "GET", strings.TrimSuffix(c.Ctrl, "/")+"/api/v2/current/login-status?needToken=true", nil, nil)
	if err != nil {
		return nil, "", err
	}
	var st struct {
		Login bool   `json:"login"`
		Csrf  string `json:"csrfToken"`
	}
	if err := omParse(b, &st); err != nil || !st.Login || st.Csrf == "" {
		return nil, "", fmt.Errorf("ล็อกอินแล้วแต่ controller ไม่รับ — เช็กที่อยู่ controller")
	}
	return cl, st.Csrf, nil
}

func omGet(cl *http.Client, csrf, base, path string, v any) error {
	res, b, err := omDo(cl, "GET", base+path, map[string]string{"Csrf-Token": csrf}, nil)
	if err != nil {
		return err
	}
	if res.StatusCode != 200 {
		return fmt.Errorf("HTTP %d", res.StatusCode)
	}
	return omParse(b, v)
}

type rawTopo struct {
	MAC        string     `json:"mac"`
	UpperPort  any        `json:"upperPort"`
	Successors []*rawTopo `json:"successors"`
	DevRxRate  int64      `json:"devRxRate"`
	DevTxRate  int64      `json:"devTxRate"`
}

// upperPort อาจเป็นเลข หรือ {port:{port:9}, linkSpeed:…} → คืนเฉพาะเลขพอร์ต
func portOf(v any) string {
	for i := 0; i < 4; i++ {
		m, ok := v.(map[string]any)
		if !ok {
			break
		}
		v = m["port"]
	}
	switch x := v.(type) {
	case float64:
		return fmt.Sprint(int(x))
	case string:
		return x
	}
	return ""
}

// รหัสความเร็วลิงก์ของ Omada → Mbps
func linkMbps(c int) int {
	switch c {
	case 1:
		return 10
	case 2:
		return 100
	case 3:
		return 1000
	case 4:
		return 2500
	case 5:
		return 10000
	case 6:
		return 5000
	}
	return 0
}

func freqCh(f int) int {
	switch {
	case f >= 2412 && f <= 2472:
		return (f-2412)/5 + 1
	case f == 2484:
		return 14
	case f >= 5000 && f < 5900:
		return (f - 5000) / 5
	case f >= 5955:
		return (f - 5950) / 5
	}
	return 0
}

func convTopo(in []*rawTopo, depth int) []*omadaNode {
	var out []*omadaNode
	for _, r := range in {
		if r == nil || depth > 12 {
			continue
		}
		n := &omadaNode{MAC: r.MAC, Children: convTopo(r.Successors, depth+1), Rx: r.DevRxRate, Tx: r.DevTxRate}
		n.Port = portOf(r.UpperPort)
		if m, ok := r.UpperPort.(map[string]any); ok {
			if v, ok := m["linkSpeed"].(float64); ok {
				n.Speed = linkMbps(int(v))
			}
		}
		out = append(out, n)
	}
	return out
}

func omFetch(cl *http.Client, csrf, ctrl string) ([]omadaSite, error) {
	base := strings.TrimSuffix(ctrl, "/") + "/api/v2"
	var sl struct {
		Data []struct {
			ID   string `json:"id"`
			Name string `json:"name"`
		} `json:"data"`
	}
	if err := omGet(cl, csrf, base, "/sites?currentPage=1&currentPageSize=100", &sl); err != nil {
		return nil, err
	}
	var out []omadaSite
	for _, s := range sl.Data {
		site := omadaSite{ID: s.ID, Name: s.Name, Devices: []omadaDev{}}
		var gd struct {
			Data []struct {
				Name, IP, MAC, Type, ShowModel, Uptime, FirmwareVersion string
				StatusCategory                                          int
				ClientNum, CPUUtil, MemUtil                             int
				LastSeen                                                int64
				NeedUpgrade                                             bool
			} `json:"data"`
		}
		if err := omGet(cl, csrf, base, "/sites/"+url.PathEscape(s.ID)+"/grid/devices?currentPage=1&currentPageSize=200", &gd); err != nil {
			return nil, err
		}
		for _, d := range gd.Data {
			site.Devices = append(site.Devices, omadaDev{Name: d.Name, IP: d.IP, MAC: d.MAC, Type: d.Type, Model: d.ShowModel,
				Online: d.StatusCategory == 1, Clients: d.ClientNum, CPU: d.CPUUtil, Mem: d.MemUtil, Uptime: d.Uptime, FW: d.FirmwareVersion, LastSeen: d.LastSeen, Upgrade: d.NeedUpgrade})
		}
		sp := "/sites/" + url.PathEscape(s.ID)
		var tp struct {
			TopologyArray []*rawTopo `json:"topologyArray"`
		}
		if omGet(cl, csrf, base, sp+"/topology", &tp) == nil {
			site.Tree = convTopo(tp.TopologyArray, 0)
		}
		omExtras(cl, csrf, base, sp, &site)
		out = append(out, site)
	}
	return out, nil
}

// omRound ดึงข้อมูล 1 รอบ (ล็อกอินใหม่เมื่อ session หมด)
func omRound(force bool) {
	c := omCfg()
	if c.Email == "" || c.Password == "" || c.Ctrl == "" {
		return
	}
	omMu.Lock()
	if !force && time.Now().Before(omPause) {
		omMu.Unlock()
		return
	}
	cl, csrf := omClient, omCsrf
	omMu.Unlock()
	var sites []omadaSite
	var err error
	if cl != nil {
		sites, err = omFetch(cl, csrf, c.Ctrl)
	}
	if cl == nil || err != nil {
		cl, csrf, err = omLogin(c)
		if err == nil {
			sites, err = omFetch(cl, csrf, c.Ctrl)
		}
	}
	omMu.Lock()
	defer omMu.Unlock()
	if err != nil {
		omClient, omCsrf = nil, ""
		omSnap.Err, omSnap.ErrAt = err.Error(), nowMs()
		omPause = time.Now().Add(15 * time.Minute)
		if strings.Contains(err.Error(), "(-20601)") { // รหัสผิด: หยุดลองจนกว่าจะบันทึกรหัสใหม่ (กันบัญชีถูกล็อก)
			omPause = time.Now().Add(24 * 365 * time.Hour)
		}
		return
	}
	omClient, omCsrf, omPause = cl, csrf, time.Time{}
	clientRates(omSnap, sites, nowMs())
	omSnap = omadaSnap{At: nowMs(), Sites: sites}
	b, _ := json.Marshal(omSnap)
	os.WriteFile(omPath(), b, 0o600)
	go omTrack(sites, c)
}

func omLoop() {
	omMu.Lock()
	if b, err := os.ReadFile(omPath()); err == nil {
		json.Unmarshal(b, &omSnap)
	}
	omMu.Unlock()
	for {
		omRound(false)
		select {
		case <-omKick:
			omRound(true)
		case <-time.After(30 * time.Second):
		}
	}
}

// GET → ข้อมูลล่าสุด · POST {email,password,ctrl} บันทึกแล้วลองทันที · POST {refresh:true} ดึงใหม่ · POST {clear:true} ลบค่าตั้ง
func apiOmada(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost {
		var b struct {
			Email, Password, Ctrl string
			Refresh, Clear        bool
			Notify                *struct{ Down, New, Morn, Net bool }
			Alias                 *struct{ MAC, Name string }
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		switch {
		case b.Alias != nil:
			mac, nm := strings.ToUpper(strings.TrimSpace(b.Alias.MAC)), strings.TrimSpace(b.Alias.Name)
			if !regexp.MustCompile(`^[0-9A-F]{2}(-[0-9A-F]{2}){5}$`).MatchString(mac) || len([]rune(nm)) > 60 {
				fail(w, "bad request")
				return
			}
			cfgMu.Lock()
			if cfg.Omada.Names == nil {
				cfg.Omada.Names = map[string]string{}
			}
			if nm == "" {
				delete(cfg.Omada.Names, mac)
			} else {
				cfg.Omada.Names[mac] = nm
			}
			saveCfg()
			cfgMu.Unlock()
			omMu.Lock() // ใช้ชื่อใหม่ทันทีในข้อมูลล่าสุด
			for i := range omSnap.Sites {
				for j := range omSnap.Sites[i].Clients {
					if c := &omSnap.Sites[i].Clients[j]; c.MAC == mac {
						if nm != "" {
							c.Name = nm
						} else {
							c.Name = mac
						}
					}
				}
			}
			omMu.Unlock()
		case b.Notify != nil:
			cfgMu.Lock()
			cfg.Omada.NoDown, cfg.Omada.NoNew, cfg.Omada.NoMorn, cfg.Omada.NoNet = !b.Notify.Down, !b.Notify.New, !b.Notify.Morn, !b.Notify.Net
			saveCfg()
			cfgMu.Unlock()
		case b.Clear:
			cfgMu.Lock()
			cfg.Omada = omadaCfg{}
			saveCfg()
			cfgMu.Unlock()
			omMu.Lock()
			omClient, omCsrf, omSnap = nil, "", omadaSnap{}
			os.Remove(omPath())
			omMu.Unlock()
		case b.Refresh:
			omRound(true)
		default:
			ctrl := strings.TrimSuffix(strings.TrimSpace(b.Ctrl), "/")
			if !regexp.MustCompile(`^https://[a-z0-9.-]+\.tplinkcloud\.com/[A-Za-z0-9]+$`).MatchString(ctrl) {
				fail(w, "ที่อยู่ controller ไม่ถูกต้อง")
				return
			}
			cfgMu.Lock()
			cfg.Omada.Email, cfg.Omada.Ctrl = strings.TrimSpace(b.Email), ctrl
			if b.Password != "" {
				cfg.Omada.Password = b.Password
			}
			saveCfg()
			cfgMu.Unlock()
			omMu.Lock()
			omClient, omCsrf = nil, ""
			omMu.Unlock()
			omRound(true)
		}
	}
	c := omCfg()
	omMu.Lock()
	snap := omSnap
	omMu.Unlock()
	writeJSON(w, map[string]any{"email": c.Email, "ctrl": c.Ctrl, "hasPw": c.Password != "", "snap": snap,
		"notify": map[string]bool{"down": !c.NoDown, "new": !c.NoNew, "morn": !c.NoMorn, "net": !c.NoNet}})
}

// omExtras ดึงข้อมูลเสริม: พอร์ต Switch, วิทยุ AP, เครื่องที่ต่อ, ภาพรวม (ส่วนที่ดึงไม่ได้ข้ามไป)
func omExtras(cl *http.Client, csrf, base, sp string, site *omadaSite) {
	up := map[string]*omadaNode{}
	var walk func(ns []*omadaNode)
	walk = func(ns []*omadaNode) {
		for _, n := range ns {
			up[n.MAC] = n
			walk(n.Children)
		}
	}
	walk(site.Tree)
	name := map[string]string{}
	for _, d := range site.Devices {
		name[d.MAC] = d.Name
	}
	// เครื่องที่ต่อ
	var cs struct {
		Data []struct {
			Name, IP, MAC, ApName, SwitchName, SwitchMac, Ssid, DeviceType string
			Wireless                                                       bool
			Port, Rssi, Channel, RxRate                                    int
			TrafficDown, TrafficUp, Uptime                                 int64
		} `json:"data"`
	}
	if omGet(cl, csrf, base, sp+"/clients?currentPage=1&currentPageSize=500&filters.active=true", &cs) == nil {
		for _, c := range cs.Data {
			oc := omadaClient{Name: c.Name, IP: c.IP, MAC: c.MAC, Wireless: c.Wireless, SSID: c.Ssid, RSSI: c.Rssi, Ch: c.Channel, Rate: c.RxRate / 1000, Down: c.TrafficDown, Up: c.TrafficUp, Uptime: c.Uptime, Kind: c.DeviceType}
			if oc.Name == "" {
				oc.Name = c.MAC
			}
			if n := omCfg().Names[c.MAC]; n != "" {
				oc.Name = n
			}
			if c.Wireless {
				oc.Via = c.ApName
			} else {
				oc.Via, oc.Port = name[c.SwitchMac], c.Port
				if oc.Via == "" {
					oc.Via = c.SwitchName
				}
			}
			site.Clients = append(site.Clients, oc)
		}
	}
	peers := map[string]string{} // "switchMAC/port" → ชื่อที่ต่อ
	for _, c := range site.Clients {
		if !c.Wireless && c.Port > 0 {
			for _, d := range site.Devices {
				if d.Name == c.Via {
					peers[d.MAC+"/"+fmt.Sprint(c.Port)] = c.Name
				}
			}
		}
	}
	var used, total int
	for i := range site.Devices {
		d := &site.Devices[i]
		if n := up[d.MAC]; n != nil {
			d.UpSpeed = n.Speed
		}
		if !d.Online {
			continue
		}
		switch d.Type {
		case "switch":
			var ps []struct {
				Port       int    `json:"port"`
				Name       string `json:"name"`
				PortStatus struct {
					LinkStatus, LinkSpeed  int
					PoePower               float64
					Rx, Tx, RxRate, TxRate int64
				} `json:"portStatus"`
			}
			if omGet(cl, csrf, base, sp+"/switches/"+url.PathEscape(d.MAC)+"/ports", &ps) != nil {
				continue
			}
			for _, p := range ps {
				st := p.PortStatus
				op := omadaPort{Port: p.Port, Name: p.Name, Up: st.LinkStatus == 1, Speed: linkMbps(st.LinkSpeed), PoE: st.PoePower, Rx: st.Rx, Tx: st.Tx, RxRate: st.RxRate, TxRate: st.TxRate, Peer: peers[d.MAC+"/"+fmt.Sprint(p.Port)]}
				if op.Up {
					used++
				}
				total++
				d.PoEW += st.PoePower
				d.Ports = append(d.Ports, op)
			}
			site.PoEW += d.PoEW
		case "ap":
			var ap struct {
				RadioSetting2g, RadioSetting5g struct {
					Freq, TxPower int
					ChannelWidth  string
					RadioEnable   bool
				}
			}
			if omGet(cl, csrf, base, sp+"/eaps/"+url.PathEscape(d.MAC), &ap) == nil {
				add := func(b string, f, pw int, w string, on bool) {
					if f > 0 {
						d.Radios = append(d.Radios, omadaRadio{Band: b, Ch: freqCh(f), Width: w, Power: pw, On: on})
					}
				}
				add("2.4G", ap.RadioSetting2g.Freq, ap.RadioSetting2g.TxPower, ap.RadioSetting2g.ChannelWidth, ap.RadioSetting2g.RadioEnable)
				add("5G", ap.RadioSetting5g.Freq, ap.RadioSetting5g.TxPower, ap.RadioSetting5g.ChannelWidth, ap.RadioSetting5g.RadioEnable)
			}
		}
	}
	site.Ports = [2]int{used, total}
	linkPorts(site, up)
	var ws struct {
		ChannelUtilization int `json:"channelUtilization"`
	}
	if omGet(cl, csrf, base, sp+"/dashboard/wifiSummary", &ws) == nil {
		site.ChUtil = ws.ChannelUtilization
	}
	// ประมาณการใช้เน็ต: พอร์ตของ Switch ตัวบนสุดที่ไม่ได้ต่ออุปกรณ์ Omada/เครื่องที่รู้จัก และมีข้อมูลผ่านมากสุด
	if len(site.Tree) > 0 {
		root := site.Tree[0].MAC
		for _, d := range site.Devices {
			if d.MAC != root {
				continue
			}
			var best *omadaPort
			// พอร์ตที่เราเตอร์เสียบอยู่ = พอร์ตที่มีเครื่อง IP ลงท้าย .1 (เกตเวย์) ต่ออยู่
			gw := false
			for _, c := range site.Clients {
				if !c.Wireless && c.Port > 0 && c.Via == d.Name && strings.HasSuffix(c.IP, ".1") {
					for i := range d.Ports {
						if d.Ports[i].Port == c.Port && d.Ports[i].Up {
							best, gw = &d.Ports[i], true
						}
					}
				}
			}
			for i := range d.Ports {
				if gw {
					break
				}
				p := &d.Ports[i]
				if !p.Up || p.Peer != "" {
					continue
				}
				if best == nil || p.Rx+p.Tx > best.Rx+best.Tx {
					best = p
				}
			}
			if best != nil {
				site.Wan = [2]int64{best.TxRate, best.RxRate} // มุมมองของ Switch: ส่งออก = ข้อมูลที่ลงมาจากเน็ต
			}
		}
	}
}

// ---------- ประวัติ / uptime / เครื่องแปลกหน้า / แจ้งเตือน (แอปเก็บเอง) ----------

type omEvent struct {
	At   int64  `json:"at"`
	Site string `json:"site"`
	Dev  string `json:"dev"`
	Kind string `json:"kind"` // down | up | slow | fast | new
	Note string `json:"note,omitempty"`
}

type omHist struct {
	Events    []omEvent           `json:"events"`
	Online    map[string]bool     `json:"online"`
	Speed     map[string]int      `json:"speed"`
	DownSince map[string]int64    `json:"downSince"`
	Notified  map[string]bool     `json:"notified"`
	Days      map[string][2]int   `json:"days"`  // "2006-01-02|mac" → [รอบที่ออนไลน์, รอบทั้งหมด]
	Known     map[string]int64    `json:"known"` // MAC เครื่องที่เคยเห็น → ครั้งแรก
	Hours     map[string][2]int64 `json:"hours"` // "2006-01-02 15|siteID" → [ลง, ขึ้น] (หน่วยตาม Omada × วินาที)
	MornDay   string              `json:"mornDay"`
	NetDown   map[string]int64    `json:"netDown"` // siteID → เริ่มหลุดเมื่อ (อุปกรณ์ Omada หลุดพร้อมกันทั้งหมด)
	NetNoti   map[string]bool     `json:"netNoti"`
	LastAt    int64               `json:"lastAt"`
}

var (
	ohMu sync.Mutex
	oh   omHist
	ohOK bool
)

func ohPath() string { return filepath.Join(filepath.Dir(cfgPath()), "omada-hist.json") }

// ต้องถือ ohMu
func ohLoad() {
	if ohOK {
		return
	}
	ohOK = true
	if b, err := os.ReadFile(ohPath()); err == nil {
		json.Unmarshal(b, &oh)
	}
	if oh.Online == nil {
		oh.Online = map[string]bool{}
	}
	if oh.Speed == nil {
		oh.Speed = map[string]int{}
	}
	if oh.DownSince == nil {
		oh.DownSince = map[string]int64{}
	}
	if oh.Notified == nil {
		oh.Notified = map[string]bool{}
	}
	if oh.Days == nil {
		oh.Days = map[string][2]int{}
	}
	if oh.Known == nil {
		oh.Known = map[string]int64{}
	}
	if oh.Hours == nil {
		oh.Hours = map[string][2]int64{}
	}
	if oh.NetDown == nil {
		oh.NetDown = map[string]int64{}
	}
	if oh.NetNoti == nil {
		oh.NetNoti = map[string]bool{}
	}
}

// amLeader: ส่ง LINE จากเครื่องผู้ดูแลเครื่องเดียว (IP VPN น้อยสุดในบรรดาที่ซิงก์กันอยู่) กันแจ้งซ้ำ
func amLeader() bool {
	me := myVPNIP()
	syncMu.Lock()
	defer syncMu.Unlock()
	sstLoad()
	for ip, p := range sst.Peers {
		if nowMs()-p.LastOK < 90*1000 && adminIPRe.MatchString(ip) && ipLess(ip, me) {
			return false
		}
	}
	return true
}

func ipLess(a, b string) bool {
	pa, pb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < 4 && i < len(pa) && i < len(pb); i++ {
		var x, y int
		fmt.Sscan(pa[i], &x)
		fmt.Sscan(pb[i], &y)
		if x != y {
			return x < y
		}
	}
	return false
}

func omTrack(sites []omadaSite, c omadaCfg) {
	ohMu.Lock()
	ohLoad()
	now := time.Now()
	ms := now.UnixMilli()
	dt := int64(30)
	if oh.LastAt > 0 {
		if d := (ms - oh.LastAt) / 1000; d >= 1 && d <= 300 {
			dt = d
		}
	}
	oh.LastAt = ms
	day := now.Format("2006-01-02")
	hour := now.Format("2006-01-02 15")
	first := len(oh.Online) == 0
	var msgs []string
	add := func(e omEvent) { oh.Events = append(oh.Events, e) }
	for _, s := range sites {
		allOff := siteAllOff(s)
		if allOff {
			if _, ok := oh.NetDown[s.ID]; !ok {
				oh.NetDown[s.ID] = ms
				add(omEvent{At: ms, Site: s.Name, Dev: "อินเทอร์เน็ต/ไฟที่โรงเรียน", Kind: "netdown"})
			}
			if t := oh.NetDown[s.ID]; ms-t >= 2*60*1000 && !oh.NetNoti[s.ID] && !first {
				oh.NetNoti[s.ID] = true
				if !c.NoNet {
					msgs = append(msgs, fmt.Sprintf("🔴 เน็ต/ไฟที่ %s น่าจะล่ม: อุปกรณ์ Omada หลุดพร้อมกันทั้ง %d ตัว ตั้งแต่ %s", s.Name, len(s.Devices), time.UnixMilli(t).Format("15:04")))
				}
			}
		} else if t, ok := oh.NetDown[s.ID]; ok {
			add(omEvent{At: ms, Site: s.Name, Dev: "อินเทอร์เน็ต/ไฟที่โรงเรียน", Kind: "netup", Note: fmt.Sprint((ms - t) / 1000)})
			if oh.NetNoti[s.ID] && !c.NoNet {
				msgs = append(msgs, fmt.Sprintf("✅ เน็ตที่ %s กลับมาแล้ว · หลุดไป %d นาที", s.Name, (ms-t)/60000))
			}
			delete(oh.NetDown, s.ID)
			delete(oh.NetNoti, s.ID)
		}
		for _, d := range s.Devices {
			k := day + "|" + d.MAC
			v := oh.Days[k]
			v[1]++
			if d.Online {
				v[0]++
			}
			oh.Days[k] = v
			was, seen := oh.Online[d.MAC]
			if seen && was != d.Online {
				if d.Online {
					note := ""
					if t := oh.DownSince[d.MAC]; t > 0 {
						note = fmt.Sprint((ms - t) / 1000)
					}
					add(omEvent{At: ms, Site: s.Name, Dev: d.Name, Kind: "up", Note: note})
					if oh.Notified[d.MAC] && !c.NoDown && !oh.NetNoti[s.ID] {
						msgs = append(msgs, fmt.Sprintf("✅ %s กลับมาออนไลน์แล้ว (%s)", d.Name, s.Name))
					}
					delete(oh.DownSince, d.MAC)
					delete(oh.Notified, d.MAC)
				} else {
					add(omEvent{At: ms, Site: s.Name, Dev: d.Name, Kind: "down"})
					oh.DownSince[d.MAC] = ms
				}
			}
			if !d.Online {
				if _, ok := oh.DownSince[d.MAC]; !ok {
					oh.DownSince[d.MAC] = ms
				}
				if t := oh.DownSince[d.MAC]; ms-t >= 3*60*1000 && !oh.Notified[d.MAC] && !first {
					oh.Notified[d.MAC] = true
					if !c.NoDown && !allOff {
						msgs = append(msgs, fmt.Sprintf("🔴 %s หลุด (%s) · IP %s", d.Name, s.Name, d.IP))
					}
				}
			}
			oh.Online[d.MAC] = d.Online
			if d.Online && d.UpSpeed > 0 {
				if p := oh.Speed[d.MAC]; p > 0 && p != d.UpSpeed {
					kind := "slow"
					if d.UpSpeed > p {
						kind = "fast"
					}
					add(omEvent{At: ms, Site: s.Name, Dev: d.Name, Kind: kind, Note: fmt.Sprintf("%d→%d", p, d.UpSpeed)})
				}
				oh.Speed[d.MAC] = d.UpSpeed
			}
		}
		for _, cl := range s.Clients {
			if _, ok := oh.Known[cl.MAC]; ok {
				continue
			}
			oh.Known[cl.MAC] = ms
			if !first {
				add(omEvent{At: ms, Site: s.Name, Dev: cl.Name, Kind: "new", Note: cl.Via})
				if !c.NoNew {
					msgs = append(msgs, fmt.Sprintf("🆕 เครื่องใหม่เข้าวง %s: %s (ผ่าน %s)", s.Name, cl.Name, cl.Via))
				}
			}
		}
		h := oh.Hours[hour+"|"+s.ID]
		h[0] += s.Wan[0] * dt
		h[1] += s.Wan[1] * dt
		oh.Hours[hour+"|"+s.ID] = h
	}
	if now.Hour() == 8 && oh.MornDay != day && !c.NoMorn {
		oh.MornDay = day
		var lines []string
		for _, s := range sites {
			on := 0
			for _, d := range s.Devices {
				if d.Online {
					on++
				}
			}
			lines = append(lines, fmt.Sprintf("• %s: อุปกรณ์ออนไลน์ %d/%d · เครื่องที่ต่อ %d", s.Name, on, len(s.Devices), len(s.Clients)))
		}
		msgs = append(msgs, "☀️ สรุปเครือข่ายเช้านี้\n"+strings.Join(lines, "\n"))
	}
	cut := now.AddDate(0, 0, -31).Format("2006-01-02")
	for k := range oh.Days {
		if k[:10] < cut {
			delete(oh.Days, k)
		}
	}
	hcut := now.Add(-48 * time.Hour).Format("2006-01-02 15")
	for k := range oh.Hours {
		if k[:13] < hcut {
			delete(oh.Hours, k)
		}
	}
	ecut := now.AddDate(0, 0, -30).UnixMilli()
	for len(oh.Events) > 0 && (oh.Events[0].At < ecut || len(oh.Events) > 800) {
		oh.Events = oh.Events[1:]
	}
	b, _ := json.Marshal(oh)
	os.WriteFile(ohPath(), b, 0o600)
	ohMu.Unlock()
	trendRecord(sites, ms)
	if len(msgs) > 0 && amLeader() {
		linePush(strings.Join(msgs, "\n"))
	}
}

// GET /api/omadahist?site=ID → เหตุการณ์ 7 วัน, uptime 30 วัน, ข้อมูลรายชั่วโมง, เวลาที่เห็นเครื่องครั้งแรก
func apiOmadaHist(w http.ResponseWriter, r *http.Request) {
	site := r.URL.Query().Get("site")
	ohMu.Lock()
	ohLoad()
	ev := []omEvent{}
	wk := time.Now().AddDate(0, 0, -7).UnixMilli()
	for i := len(oh.Events) - 1; i >= 0; i-- {
		if oh.Events[i].At >= wk {
			ev = append(ev, oh.Events[i])
		}
	}
	days := map[string][2]int{}
	for k, v := range oh.Days {
		days[k] = v
	}
	hours := map[string][2]int64{}
	for k, v := range oh.Hours {
		if strings.HasSuffix(k, "|"+site) {
			hours[k[:13]] = v
		}
	}
	firstSeen := map[string]int64{}
	for k, v := range oh.Known {
		firstSeen[k] = v
	}
	ohMu.Unlock()
	writeJSON(w, map[string]any{"events": ev, "days": days, "hours": hours, "firstSeen": firstSeen})
}

// linkPorts: จับคู่พอร์ตที่อุปกรณ์ Omada ต่อถึงกัน
// upperPort ใน topology เป็นเลขพอร์ตฝั่ง "ลูก" (เช่น SFP ของ Switch ตัวล่าง) ไม่ใช่ฝั่งตัวบน
// → ฝั่งลูก: ใช้เลขนั้น · ฝั่งแม่: เลือกพอร์ตที่ลิงก์ขึ้นอยู่ ยังไม่มีเจ้าของ และทราฟฟิกสวนทางกันใกล้ที่สุด
func linkPorts(site *omadaSite, up map[string]*omadaNode) {
	dev := map[string]*omadaDev{}
	for i := range site.Devices {
		dev[site.Devices[i].MAC] = &site.Devices[i]
	}
	portN := func(d *omadaDev, n string) *omadaPort {
		for i := range d.Ports {
			if fmt.Sprint(d.Ports[i].Port) == n {
				return &d.Ports[i]
			}
		}
		return nil
	}
	abs := func(x int64) int64 {
		if x < 0 {
			return -x
		}
		return x
	}
	for pmac, pn := range up {
		par := dev[pmac]
		if par == nil {
			continue
		}
		for _, k := range pn.Children {
			ch := dev[k.MAC]
			if ch == nil {
				continue
			}
			// AP (ไม่มีพอร์ตให้ดู): upperPort คือเลขพอร์ตบน Switch ตัวบนโดยตรง
			if len(ch.Ports) == 0 {
				if pp := portN(par, k.Port); pp != nil && pp.Up && pp.Peer == "" {
					pp.Peer = ch.Name
					ch.UpPort = k.Port
					continue
				}
			}
			// ทราฟฟิกฝั่งลูก (มองจากลูก): ส่ง/รับ
			var ctx, crx int64 = k.Tx, k.Rx
			if cp := portN(ch, k.Port); cp != nil && cp.Up {
				cp.Peer = par.Name
				ctx, crx = cp.TxRate, cp.RxRate
				ch.UpOwn = k.Port
			}
			var best *omadaPort
			var bestD int64 = -1
			for i := range par.Ports {
				pp := &par.Ports[i]
				if !pp.Up || pp.Peer != "" || (k.Speed > 0 && pp.Speed > 0 && pp.Speed != k.Speed) {
					continue
				}
				d := abs(pp.RxRate-ctx) + abs(pp.TxRate-crx)
				if fmt.Sprint(pp.Port) == k.Port {
					d -= d / 4 // เลขตรงกันได้แต้มต่อเล็กน้อย
				}
				if bestD < 0 || d < bestD {
					best, bestD = pp, d
				}
			}
			if best != nil {
				best.Peer = ch.Name
				ch.UpPort = fmt.Sprint(best.Port)
			}
		}
	}
}
