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
	Email    string `json:"email,omitempty"`
	Password string `json:"password,omitempty"` // เก็บในไฟล์ตั้งค่าของผู้ใช้เท่านั้น ไม่ส่งกลับหน้าเว็บ
	Ctrl     string `json:"ctrl,omitempty"`     // https://aps1-api-omada-essential-controller.tplinkcloud.com/<omadacId>
}

type omadaDev struct {
	Name     string `json:"name"`
	IP       string `json:"ip"`
	MAC      string `json:"mac"`
	Type     string `json:"type"` // switch | ap | gateway
	Model    string `json:"model"`
	Online   bool   `json:"online"`
	Clients  int    `json:"clients"`
	CPU      int    `json:"cpu"`
	Mem      int    `json:"mem"`
	Uptime   string `json:"uptime,omitempty"`
	FW       string `json:"fw,omitempty"`
	LastSeen int64  `json:"lastSeen,omitempty"`
	Upgrade  bool   `json:"upgrade,omitempty"`
}

type omadaNode struct {
	MAC      string       `json:"mac"`
	Port     string       `json:"port,omitempty"`
	Children []*omadaNode `json:"kids,omitempty"`
}

type omadaSite struct {
	ID      string       `json:"id"`
	Name    string       `json:"name"`
	Devices []omadaDev   `json:"devices"`
	Tree    []*omadaNode `json:"tree"`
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

func convTopo(in []*rawTopo, depth int) []*omadaNode {
	var out []*omadaNode
	for _, r := range in {
		if r == nil || depth > 12 {
			continue
		}
		n := &omadaNode{MAC: r.MAC, Children: convTopo(r.Successors, depth+1)}
		n.Port = portOf(r.UpperPort)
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
		var tp struct {
			TopologyArray []*rawTopo `json:"topologyArray"`
		}
		if omGet(cl, csrf, base, "/sites/"+url.PathEscape(s.ID)+"/topology", &tp) == nil {
			site.Tree = convTopo(tp.TopologyArray, 0)
		}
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
	omSnap = omadaSnap{At: nowMs(), Sites: sites}
	b, _ := json.Marshal(omSnap)
	os.WriteFile(omPath(), b, 0o600)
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
		case <-time.After(60 * time.Second):
		}
	}
}

// GET → ข้อมูลล่าสุด · POST {email,password,ctrl} บันทึกแล้วลองทันที · POST {refresh:true} ดึงใหม่ · POST {clear:true} ลบค่าตั้ง
func apiOmada(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost {
		var b struct {
			Email, Password, Ctrl string
			Refresh, Clear        bool
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		switch {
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
	writeJSON(w, map[string]any{"email": c.Email, "ctrl": c.Ctrl, "hasPw": c.Password != "", "snap": snap})
}
