package main

// ลิงก์ดาวน์โหลดเครื่องลูก + รหัสจับคู่
// - เปิดออกอินเทอร์เน็ตผ่าน Tailscale Funnel (https://<เครื่องนี้>.ts.net) → ตัวฟังเฉพาะ 127.0.0.1:47802
// - เปิดให้ภายนอกแค่ 3 ทาง: GET / (หน้าโหลด), GET /dl (ตัวติดตั้งกลาง ไม่มีกุญแจ/รหัสในไฟล์), POST /pair (แลกรหัส 6 หลัก)
// - รหัส: สุ่ม 6 หลัก หมดอายุ 15 นาที ใช้ได้ครั้งเดียว ผิดเกิน 5 ครั้งใช้ไม่ได้ · ผิดรวมเกิน 20 ครั้ง/10 นาที ปิดรับชั่วคราว
// - แลกรหัสสำเร็จ → ส่งกุญแจ Tailscale (ถ้ามี OAuth: สร้างใหม่ใช้ได้เครื่องเดียว) + รหัส RustDesk + IP เครื่องผู้ดูแล

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"fmt"
	"io"
	"math/big"
	"net"
	"net/http"
	"os"
	"os/exec"
	"regexp"
	"strings"
	"sync"
	"time"
)

const (
	pairPort     = "47802"
	pairTarget   = "http://127.0.0.1:" + pairPort
	pairCodeLife = 15 * time.Minute
)

type pairEvent struct {
	At   int64  `json:"at"`
	Host string `json:"host"`
	OK   bool   `json:"ok"`
	Note string `json:"note,omitempty"`
}

var (
	pairMu      sync.Mutex
	pairLn      net.Listener
	pairCode    string
	pairExp     time.Time
	pairTries   int
	pairFails   []time.Time // ผิดรวมทุกรหัส (กันเดาสุ่ม)
	pairLog     []pairEvent
	pairURL     string // https://xxx.ts.net
	pairErr     string
	pairApprove string // หน้าอนุมัติ Funnel ล่าสุด
)

var pairEnableRe = regexp.MustCompile(`https://login\.tailscale\.com/[^\s"']+`)

func pairOn() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.PairOn
}

// pairLoop เปิด/ปิดตัวฟังในเครื่องตามค่าตั้ง (Funnel ชี้มาที่ตัวนี้)
func pairLoop() {
	for {
		pairMu.Lock()
		on := pairLn != nil
		pairMu.Unlock()
		if want := pairOn(); want && !on {
			if ln, err := net.Listen("tcp", "127.0.0.1:"+pairPort); err == nil {
				pairMu.Lock()
				pairLn = ln
				pairMu.Unlock()
				go http.Serve(ln, pairMux())
			}
		} else if !want && on {
			pairMu.Lock()
			pairLn.Close()
			pairLn = nil
			pairMu.Unlock()
		}
		time.Sleep(5 * time.Second)
	}
}

func pairSelfURL() string {
	st, err := tailscaleStatus()
	if err != nil || st.Self == nil {
		return ""
	}
	h := strings.TrimSuffix(st.Self.DNSName, ".")
	if h == "" {
		return ""
	}
	return "https://" + h
}

// funnel status: ours = ชี้มาที่ตัวฟังนี้ · other = มีอย่างอื่นใช้พอร์ต 443 อยู่
func pairFunnelState() (ours, other bool) {
	out, _ := ts(8*time.Second, "funnel", "status", "--json")
	if strings.Contains(out, "127.0.0.1:"+pairPort) {
		ours = true
	}
	var sc struct {
		Web map[string]struct {
			Handlers map[string]struct{ Proxy, Path, Text string }
		}
		TCP map[string]json.RawMessage
	}
	if json.Unmarshal([]byte(out), &sc) == nil {
		for hp, w := range sc.Web {
			if !strings.HasSuffix(hp, ":443") {
				continue
			}
			for _, h := range w.Handlers {
				if !strings.Contains(h.Proxy, "127.0.0.1:"+pairPort) {
					other = true
				}
			}
		}
	}
	return
}

func pairEnable() (enableURL string, err error) {
	if _, other := pairFunnelState(); other {
		return "", fmt.Errorf("พอร์ต 443 ของ Tailscale บนเครื่องนี้ถูกใช้กับอย่างอื่นอยู่แล้ว (tailscale serve/funnel) — ไม่ทับของเดิม ปิดตัวนั้นก่อนถ้าจะใช้ลิงก์นี้")
	}
	out, e := pairFunnelCmd(25*time.Second, "funnel", "--bg", "--https=443", pairTarget)
	if m := pairEnableRe.FindString(out); m != "" {
		return m, nil
	}
	if ours, _ := pairFunnelState(); ours {
		return "", nil
	}
	if e != nil {
		msg := strings.TrimSpace(out)
		if len(msg) > 300 {
			msg = msg[:300]
		}
		return "", fmt.Errorf("เปิด Funnel ไม่สำเร็จ: %s", strings.TrimSpace(msg+" "+e.Error()))
	}
	return "", fmt.Errorf("เปิด Funnel ไม่สำเร็จ")
}

// pairFunnelCmd = ts() แต่ตัดจบแน่นอนเมื่อหมดเวลา (คำสั่ง funnel ครั้งแรกจะรอการอนุมัติค้างไว้)
func pairFunnelCmd(timeout time.Duration, args ...string) (string, error) {
	b := tailscaleBin()
	if b == "" {
		return "", fmt.Errorf("ยังไม่ได้ติดตั้ง Tailscale")
	}
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	c := exec.CommandContext(ctx, b, args...)
	hide(c)
	c.WaitDelay = 2 * time.Second
	var out bytes.Buffer
	c.Stdout, c.Stderr = &out, &out
	err := c.Run()
	return strings.TrimSpace(out.String()), err
}

func pairDisable() {
	if ours, _ := pairFunnelState(); ours {
		ts(15*time.Second, "funnel", "--https=443", "off")
	}
}

func newPairCode() string {
	n, _ := rand.Int(rand.Reader, big.NewInt(1000000))
	return fmt.Sprintf("%06d", n.Int64())
}

func pairLogAdd(e pairEvent) {
	pairLog = append([]pairEvent{e}, pairLog...)
	if len(pairLog) > 20 {
		pairLog = pairLog[:20]
	}
}

func pairStatus() map[string]any {
	pairMu.Lock()
	defer pairMu.Unlock()
	res := map[string]any{"on": pairOn(), "url": pairURL, "log": pairLog, "err": pairErr}
	if pairCode != "" && time.Now().Before(pairExp) {
		res["code"] = pairCode
		res["exp"] = pairExp.UnixMilli()
		res["tries"] = pairTries
	}
	cfgMu.Lock()
	res["ready"] = (cfg.InstKey != "" || (cfg.TsOID != "" && cfg.TsOSecret != "")) && len(cfg.InstPw) >= 8
	cfgMu.Unlock()
	return res
}

// apiPair (หน้าแอดมิน): status | on | off | code | cancel
func apiPair(w http.ResponseWriter, r *http.Request) {
	var b struct{ Action string }
	readBody(r, &b)
	switch b.Action {
	case "on":
		if u := pairSelfURL(); u == "" {
			fail(w, "เปิด VPN (Tailscale) ของเครื่องนี้ก่อน")
			return
		} else {
			pairMu.Lock()
			pairURL = u
			pairMu.Unlock()
		}
		cfgMu.Lock()
		cfg.PairOn = true
		saveCfg()
		cfgMu.Unlock()
		en, err := pairEnable()
		pairMu.Lock()
		pairErr = ""
		if err != nil {
			pairErr = err.Error()
		}
		pairMu.Unlock()
		if err != nil {
			cfgMu.Lock()
			cfg.PairOn = false
			saveCfg()
			cfgMu.Unlock()
			fail(w, err.Error())
			return
		}
		if en != "" { // ยังไม่ได้อนุมัติ Funnel ใน tailnet: เปิดหน้าอนุมัติ แล้วให้กดเปิดอีกครั้ง
			cfgMu.Lock()
			cfg.PairOn = false
			saveCfg()
			cfgMu.Unlock()
			pairMu.Lock()
			pairApprove = en
			pairMu.Unlock()
			openURL(en)
			res := pairStatus()
			res["enableURL"] = en
			writeJSON(w, res)
			return
		}
		writeJSON(w, pairStatus())
		return
	case "off":
		cfgMu.Lock()
		cfg.PairOn = false
		saveCfg()
		cfgMu.Unlock()
		pairDisable()
		pairMu.Lock()
		pairCode, pairErr = "", ""
		pairMu.Unlock()
	case "code":
		if !pairOn() {
			fail(w, "เปิดลิงก์ดาวน์โหลดก่อน")
			return
		}
		if st := pairStatus(); st["ready"] != true {
			fail(w, "ตั้งกุญแจ Tailscale และรหัส RustDesk ในส่วน \"สร้างตัวติดตั้ง\" ด้านล่างก่อน (หรือเชื่อม Tailscale อัตโนมัติ)")
			return
		}
		pairMu.Lock()
		pairCode, pairExp, pairTries, pairFails = newPairCode(), time.Now().Add(pairCodeLife), 0, nil
		pairMu.Unlock()
	case "cancel":
		pairMu.Lock()
		pairCode = ""
		pairMu.Unlock()
	default:
		if pairOn() {
			pairMu.Lock()
			if pairURL == "" {
				pairMu.Unlock()
				u := pairSelfURL()
				pairMu.Lock()
				pairURL = u
			}
			pairMu.Unlock()
		}
	}
	writeJSON(w, pairStatus())
}

// ---------- ส่วนที่เปิดออกอินเทอร์เน็ต ----------

func pairMux() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" || r.Method != "GET" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Robots-Tag", "noindex")
		href, alt := "/dl", ""
		if pairGitHubOK() {
			href, alt = pairGitHubDL, `<p class="f">ถ้าโหลดจากปุ่มด้านบนไม่ได้ <a href="/dl" download>โหลดผ่านเครื่องช่าง</a> (ช้ากว่า)</p>`
		}
		io.WriteString(w, strings.NewReplacer("{{HREF}}", href, "{{ALT}}", alt).Replace(pairPage))
	})
	mux.HandleFunc("/dl", pairDownload)
	mux.HandleFunc("/pair", pairExchange)
	mux.HandleFunc("/g", mkGrab) // ลิงก์ดาวน์โหลดไฟล์ติดตั้งใช้ครั้งเดียว
	return secHeaders(mux)
}

func secHeaders(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Frame-Options", "DENY")
		h.ServeHTTP(w, r)
	})
}

// ตัวติดตั้งกลาง = ตัวโปรแกรมนี้ + ที่อยู่ลิงก์ (ไม่มีกุญแจ ไม่มีรหัส)
func pairInstaller() ([]byte, error) {
	exe, err := os.Executable()
	if err != nil {
		return nil, err
	}
	self, err := os.ReadFile(exe)
	if err != nil {
		return nil, err
	}
	if i := bytes.LastIndex(self, []byte(ovStart)); i >= 0 && bytes.HasSuffix(self, []byte(ovEnd)) {
		self = self[:i]
	}
	pairMu.Lock()
	u := pairURL
	pairMu.Unlock()
	if u == "" {
		u = pairSelfURL()
	}
	if u == "" {
		return nil, fmt.Errorf("no url")
	}
	return append(self, overlayBytes(setupCfg{Pair: u})...), nil
}

func pairDownload(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" && r.Method != "HEAD" {
		http.NotFound(w, r)
		return
	}
	b, err := pairInstaller()
	if err != nil {
		http.Error(w, "ตอนนี้ดาวน์โหลดไม่ได้ ลองใหม่อีกครั้ง", http.StatusServiceUnavailable)
		return
	}
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Disposition", `attachment; filename="RemoteDesk-Client.exe"`)
	w.Header().Set("Content-Length", fmt.Sprint(len(b)))
	w.Header().Set("Cache-Control", "no-store")
	if r.Method == "GET" {
		w.Write(b)
	}
}

func pairExchange(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	if r.Method != "POST" {
		http.NotFound(w, r)
		return
	}
	var b struct{ Code, Host string }
	if json.NewDecoder(io.LimitReader(r.Body, 2048)).Decode(&b) != nil {
		http.Error(w, `{"error":"bad request"}`, http.StatusBadRequest)
		return
	}
	code := strings.Map(func(c rune) rune {
		if c >= '0' && c <= '9' {
			return c
		}
		return -1
	}, b.Code)
	host := strings.TrimSpace(b.Host)
	if len(host) > 60 {
		host = host[:60]
	}
	deny := func(msg string) {
		time.Sleep(700 * time.Millisecond) // ช้าลงนิดหน่อย กันยิงเดา
		w.WriteHeader(http.StatusForbidden)
		json.NewEncoder(w).Encode(map[string]string{"error": msg})
	}
	pairMu.Lock()
	now := time.Now()
	keep := pairFails[:0]
	for _, t := range pairFails {
		if now.Sub(t) < 10*time.Minute {
			keep = append(keep, t)
		}
	}
	pairFails = keep
	if len(pairFails) >= 20 {
		pairMu.Unlock()
		deny("ใส่รหัสผิดหลายครั้งเกินไป ปิดรับชั่วคราว — ให้ช่างสร้างรหัสใหม่")
		return
	}
	if pairCode == "" || now.After(pairExp) {
		pairFails = append(pairFails, now)
		pairMu.Unlock()
		deny("รหัสไม่ถูกต้องหรือหมดอายุแล้ว ขอรหัสใหม่จากช่าง")
		return
	}
	if len(code) != 6 || subtle.ConstantTimeCompare([]byte(code), []byte(pairCode)) != 1 {
		pairTries++
		pairFails = append(pairFails, now)
		left := 5 - pairTries
		if left <= 0 {
			pairCode = ""
			pairLogAdd(pairEvent{At: nowMs(), Host: host, Note: "รหัสผิดเกิน 5 ครั้ง ยกเลิกรหัสแล้ว"})
		}
		pairMu.Unlock()
		if left <= 0 {
			deny("ใส่รหัสผิดเกิน 5 ครั้ง รหัสนี้ใช้ไม่ได้แล้ว ขอรหัสใหม่จากช่าง")
		} else {
			deny(fmt.Sprintf("รหัสไม่ถูกต้อง (ลองได้อีก %d ครั้ง)", left))
		}
		return
	}
	pairCode = "" // ใช้ได้ครั้งเดียว
	pairMu.Unlock()

	cfgMu.Lock()
	key, pw := cfg.InstKey, cfg.InstPw
	cfgMu.Unlock()
	var err error
	if tsOAuthSet() {
		key, _, err = tsMintKeyOpt(false, 2*time.Hour)
	}
	admin, err2 := adminAddrs()
	if err == nil {
		err = err2
	}
	if err == nil && (!authKeyRe.MatchString(key) || len(pw) < 8) {
		err = fmt.Errorf("ยังไม่ได้ตั้งกุญแจ/รหัสในเครื่องผู้ดูแล")
	}
	pairMu.Lock()
	if err != nil {
		pairLogAdd(pairEvent{At: nowMs(), Host: host, Note: err.Error()})
		pairMu.Unlock()
		w.WriteHeader(http.StatusServiceUnavailable)
		json.NewEncoder(w).Encode(map[string]string{"error": "เครื่องผู้ดูแลยังไม่พร้อม แจ้งช่างให้ตรวจสอบ"})
		return
	}
	pairLogAdd(pairEvent{At: nowMs(), Host: host, OK: true})
	pairMu.Unlock()
	json.NewEncoder(w).Encode(map[string]string{"k": key, "p": pw, "a": admin})
}

// ตัวติดตั้งกลางบน GitHub (เร็วกว่า Funnel มาก) — ใช้เมื่อที่อยู่ลิงก์ที่ฝังในไฟล์ตรงกับเครื่องนี้
const pairGitHubDL = "https://raw.githubusercontent.com/bagwrcphoto-boop/remotedesk/main/release/RemoteDesk-Client.exe"

var (
	pairGHMu  sync.Mutex
	pairGHAt  time.Time
	pairGHURL string
)

func pairGitHubOK() bool {
	pairGHMu.Lock()
	defer pairGHMu.Unlock()
	if time.Since(pairGHAt) > 10*time.Minute {
		if rel, err := fetchRelease(); err == nil {
			pairGHURL = strings.TrimSuffix(rel.ClientURL, "/")
		}
		pairGHAt = time.Now()
	}
	pairMu.Lock()
	u := pairURL
	pairMu.Unlock()
	if u == "" {
		u = pairSelfURL()
	}
	return pairGHURL != "" && strings.EqualFold(pairGHURL, strings.TrimSuffix(u, "/"))
}

// รายชื่อคอมแอดมินทุกเครื่อง (บรรทัดละ 1 ลิงก์) — แก้ไฟล์นี้บน GitHub ได้โดยไม่ต้องออกตัวติดตั้งใหม่
var pairAdminsURL = "https://raw.githubusercontent.com/bagwrcphoto-boop/remotedesk/main/release/admins.txt"

func pairAdminList(base string) []string {
	out, seen := []string{}, map[string]bool{}
	add := func(u string) {
		u = strings.TrimSuffix(strings.TrimSpace(u), "/")
		if !strings.HasPrefix(u, "https://") || seen[strings.ToLower(u)] {
			return
		}
		seen[strings.ToLower(u)] = true
		out = append(out, u)
	}
	add(base)
	cl := &http.Client{Timeout: 10 * time.Second}
	if res, err := cl.Get(pairAdminsURL); err == nil {
		if res.StatusCode == 200 {
			b, _ := io.ReadAll(io.LimitReader(res.Body, 1<<14))
			for _, l := range strings.Split(string(b), "\n") {
				add(l)
			}
		}
		res.Body.Close()
	}
	return out
}

// ฝั่งเครื่องลูก: ส่งรหัสไปทุกคอมแอดมิน เครื่องที่สร้างรหัสจะตอบรับ
func pairRedeemAny(base, code string) (*setupCfg, error) {
	list := pairAdminList(base)
	type res struct {
		u   string
		cfg *setupCfg
		err error
	}
	ch := make(chan res, len(list))
	for _, u := range list {
		go func(u string) {
			c, err := pairRedeem(u, code)
			ch <- res{u, c, err}
		}(u)
	}
	var best, generic error
	var down []string
	for range list {
		r := <-ch
		if r.err == nil {
			return r.cfg, nil
		}
		m := r.err.Error()
		switch {
		case strings.HasPrefix(m, "ต่อเครื่องช่างไม่ได้"):
			down = append(down, pairHostOf(r.u))
		case strings.Contains(m, "หรือหมดอายุแล้ว"):
			generic = r.err
		default: // เครื่องที่มีรหัสอยู่จริง (ผิด/เกินครั้ง/ไม่พร้อม)
			if best == nil {
				best = r.err
			}
		}
	}
	if best != nil {
		return nil, best
	}
	// ติดต่อบางเครื่องไม่ได้ สำคัญกว่าคำตอบ "ไม่รู้จักรหัสนี้" จากเครื่องอื่น
	if len(down) > 0 {
		return nil, fmt.Errorf("ติดต่อเครื่องช่างไม่ได้ (%s) — ถ้ารหัสถูกสร้างจากเครื่องนั้น ให้ช่างสร้างรหัสใหม่จากเครื่องที่เปิดลิงก์อยู่", strings.Join(down, ", "))
	}
	if generic != nil {
		return nil, generic
	}
	return nil, fmt.Errorf("ต่อเครื่องช่างไม่ได้ ตรวจเน็ต หรือให้ช่างเช็กว่าเปิดคอมและเปิดลิงก์ไว้")
}

// ชื่อเครื่องจากลิงก์ ไว้บอกผู้ใช้ว่าติดต่อเครื่องไหนไม่ได้
func pairHostOf(u string) string {
	h := strings.TrimPrefix(strings.TrimPrefix(u, "https://"), "http://")
	if i := strings.Index(h, "."); i > 0 {
		h = h[:i]
	}
	return h
}

// แลกรหัสกับคอมแอดมิน 1 เครื่อง
func pairRedeem(base, code string) (*setupCfg, error) {
	host, _ := os.Hostname()
	bb, _ := json.Marshal(map[string]string{"code": code, "host": host})
	cl := &http.Client{Timeout: 60 * time.Second}
	res, err := cl.Post(strings.TrimSuffix(base, "/")+"/pair", "application/json", bytes.NewReader(bb))
	if err != nil {
		return nil, fmt.Errorf("ต่อเครื่องช่างไม่ได้ ตรวจเน็ต หรือให้ช่างเช็กว่าเปิดคอมและเปิดลิงก์ไว้")
	}
	defer res.Body.Close()
	var out struct{ K, P, A, Error string }
	json.NewDecoder(io.LimitReader(res.Body, 1<<16)).Decode(&out)
	if res.StatusCode != 200 {
		if out.Error == "" {
			out.Error = fmt.Sprintf("เครื่องช่างตอบกลับผิดพลาด (HTTP %d)", res.StatusCode)
		}
		return nil, fmt.Errorf("%s", out.Error)
	}
	if !authKeyRe.MatchString(out.K) || len(out.P) < 8 {
		return nil, fmt.Errorf("ข้อมูลจากเครื่องช่างไม่ครบ")
	}
	return &setupCfg{AuthKey: out.K, Password: out.P, Admin: out.A}, nil
}

const pairPage = `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>ติดตั้ง RemoteDesk</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(160deg,#1e3a8a,#3b6cff);font:15px/1.55 system-ui,"Segoe UI","Noto Sans Thai",sans-serif;color:#101828;padding:20px}
.c{background:#fff;border-radius:20px;padding:28px 26px;max-width:440px;width:100%;box-shadow:0 20px 60px #0004}
h1{margin:0 0 6px;font-size:21px}p{margin:0 0 14px;color:#475467}
a.b{display:block;text-align:center;background:#2f55d4;color:#fff;text-decoration:none;font-weight:600;padding:14px;border-radius:12px;font-size:16px;margin:18px 0}
ol{margin:0;padding-left:20px;color:#344054}li{margin:5px 0}.f{font-size:12.5px;color:#667085;margin-top:14px}
</style></head><body><div class="c"><h1>ติดตั้ง RemoteDesk</h1><p>ให้ช่างรีโมทเข้ามาช่วยดูแลคอมพิวเตอร์เครื่องนี้ (Windows)</p>
<a class="b" href="{{HREF}}" download>ดาวน์โหลดตัวติดตั้ง</a>
<ol><li>เปิดไฟล์ <b>RemoteDesk-Client.exe</b> ที่โหลดมา แล้วกด "ใช่" เมื่อ Windows ถาม</li><li>ใส่ <b>รหัสจับคู่ 6 หลัก</b> ที่ได้จากช่าง</li><li>รอโปรแกรมติดตั้งให้เองจนเสร็จ (3–5 นาที)</li></ol>
<p class="f">ถ้ายังไม่มีรหัส ติดต่อช่างก่อน · รหัสใช้ได้ครั้งเดียวและหมดอายุใน 15 นาที</p>{{ALT}}</div></body></html>`
