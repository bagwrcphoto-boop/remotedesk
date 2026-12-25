package main

// ฟีเจอร์ชุด 2: ping/สถานะ, แจ้งเตือน LINE, ตัวติดตั้งเครื่องลูกค้า

import (
	"bytes"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"sync"
	"time"
)

type lineCfg struct {
	Token string `json:"token,omitempty"` // Channel access token ของ LINE Official Account
	To    string `json:"to,omitempty"`    // userId / groupId ที่จะส่งไป
}

// ---------- ping เครื่องปลายทาง ----------

var pongRe = regexp.MustCompile(`via (\S+) in ([\d.]+)\s*ms`)

func apiPingPeer(w http.ResponseWriter, r *http.Request) {
	var b struct{ IP string }
	if readBody(r, &b) != nil || !peerRe.MatchString(b.IP) {
		fail(w, "bad request")
		return
	}
	out, _ := ts(12*time.Second, "ping", "-c", "1", "--timeout", "5s", b.IP)
	m := pongRe.FindStringSubmatch(out)
	if m == nil {
		writeJSON(w, map[string]any{"ok": false})
		return
	}
	via := m[1]
	writeJSON(w, map[string]any{"ok": true, "ms": m[2], "relay": strings.HasPrefix(via, "DERP"), "via": via})
}

// ---------- ตั้งค่า + แจ้งเตือน LINE ----------

func apiSettings(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if r.Method == http.MethodPost {
		var b struct{ Token, To string }
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		if t := strings.TrimSpace(b.Token); t != "" && !strings.HasPrefix(t, "••") {
			cfg.Line.Token = t
		}
		if b.Token == "" {
			cfg.Line.Token = ""
		}
		cfg.Line.To = strings.TrimSpace(b.To)
		saveCfg()
	}
	masked := ""
	if t := cfg.Line.Token; t != "" {
		masked = "••••" + t[max(0, len(t)-4):]
	}
	watch := cfg.Watch
	if watch == nil {
		watch = map[string]bool{}
	}
	instKey := ""
	if k := cfg.InstKey; len(k) > 14 {
		instKey = k[:11] + "••••" + k[len(k)-4:]
	}
	instPw := ""
	if cfg.InstPw != "" {
		instPw = "••••••••"
	}
	writeJSON(w, map[string]any{"lineToken": masked, "lineTo": cfg.Line.To, "watch": watch, "instKey": instKey, "instPw": instPw, "tsOid": cfg.TsOID, "tsOset": cfg.TsOSecret != ""})
}

func apiWatch(w http.ResponseWriter, r *http.Request) {
	var b struct {
		IP string
		On bool
	}
	if readBody(r, &b) != nil || !peerRe.MatchString(b.IP) {
		fail(w, "bad request")
		return
	}
	cfgMu.Lock()
	if cfg.Watch == nil {
		cfg.Watch = map[string]bool{}
	}
	if b.On {
		cfg.Watch[b.IP] = true
	} else {
		delete(cfg.Watch, b.IP)
	}
	saveCfg()
	cfgMu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func linePush(text string) error {
	cfgMu.Lock()
	lc := cfg.Line
	cfgMu.Unlock()
	if lc.Token == "" || lc.To == "" {
		return fmt.Errorf("ยังไม่ได้ใส่ Channel access token หรือ ID ผู้รับ")
	}
	body, _ := json.Marshal(map[string]any{"to": lc.To, "messages": []map[string]string{{"type": "text", "text": text}}})
	req, _ := http.NewRequest("POST", "https://api.line.me/v2/bot/message/push", bytes.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+lc.Token)
	req.Header.Set("Content-Type", "application/json")
	res, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)
	if err != nil {
		return fmt.Errorf("ส่งไม่ออก: %v", err)
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		var e struct{ Message string }
		json.NewDecoder(res.Body).Decode(&e)
		return fmt.Errorf("LINE ตอบกลับ %d: %s", res.StatusCode, e.Message)
	}
	return nil
}

func apiLineTest(w http.ResponseWriter, r *http.Request) {
	host, _ := os.Hostname()
	if err := linePush("✅ RemoteDesk: ทดสอบการแจ้งเตือนจาก " + host); err != nil {
		fail(w, err.Error())
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

// background: เปิดแจ้งเตือนไว้ = ทำงานต่อแม้ปิดหน้าต่าง
func background() bool {
	if tracking.Load() > 0 || mobileOn() {
		return true // ยังวัดเวลารีโมทอยู่ / เปิดให้ดูจากมือถือ
	}
	cfgMu.Lock()
	defer cfgMu.Unlock()
	tg := cfg.Telegram.Token != "" && cfg.Telegram.ChatID != ""
	line := cfg.Line.Token != "" && cfg.Line.To != ""
	return (tg || line) && len(cfg.Watch) > 0
}

var (
	offSince    = map[string]time.Time{} // เห็นว่าหลุดครั้งแรกเมื่อไร
	alerted     = map[string]bool{}      // เตือนว่าหลุดไปแล้ว (กันเตือนซ้ำรอบละครั้ง)
	lastStateMu sync.Mutex
)

func watcher() {
	for {
		checkWatch()
		time.Sleep(60 * time.Second)
	}
}

func checkWatch() {
	if !background() {
		return
	}
	st, err := tailscaleStatus()
	if err != nil || st.BackendState != "Running" {
		return
	}
	cfgMu.Lock()
	watch := map[string]bool{}
	for k := range cfg.Watch {
		watch[k] = true
	}
	names := map[string]string{}
	for ip, l := range cfg.Labels {
		if l.Name != "" {
			names[ip] = l.Name
		}
	}
	cfgMu.Unlock()
	lastStateMu.Lock()
	defer lastStateMu.Unlock()
	now := time.Now()
	work := now.Hour() >= offlineFrom && now.Hour() < offlineTo
	for _, p := range st.Peer {
		ip := ipv4(p.TailscaleIPs)
		if !watch[ip] {
			continue
		}
		name := names[ip]
		if name == "" {
			name = p.HostName
		}
		if p.Online {
			// เตือนกลับมาเฉพาะกรณีที่เคยเตือนว่าหลุดไปแล้ว ไม่งั้นเงียบ
			if alerted[ip] || thIsOpen("pc.offline|"+ip) {
				var since int64
				if t := offSince[ip]; !t.IsZero() {
					since = t.UnixMilli()
				}
				go thClose("pc.offline|"+ip, "pc.offline", name, since, "")
			}
			delete(offSince, ip)
			delete(alerted, ip)
			continue
		}
		if offSince[ip].IsZero() {
			offSince[ip] = now // เพิ่งเห็นว่าหลุด เริ่มจับเวลา
			continue
		}
		// หลุดนานเกินกำหนดและอยู่ในเวลาทำงานเท่านั้น ปิดเครื่องตอนเย็นจะไม่เข้าเงื่อนไข
		if !alerted[ip] && work && now.Sub(offSince[ip]) >= offlineGrace {
			alerted[ip] = true
			if !thIsOpen("pc.offline|" + ip) { // เตือนไว้แล้วก่อนรีสตาร์ต
				go thOpen("pc.offline|"+ip, "pc.offline", tgThread{Title: name + " หลุดเกิน " + humanDur(offlineGrace),
					Place: name, Cause: ip, Since: offSince[ip].UnixMilli()})
			}
		}
	}
}

func humanDur(d time.Duration) string {
	m := int(d.Minutes())
	if m < 60 {
		return fmt.Sprintf("%d นาที", m)
	}
	if m%60 == 0 {
		return fmt.Sprintf("%d ชม.", m/60)
	}
	return fmt.Sprintf("%d ชม. %d นาที", m/60, m%60)
}

// ---------- ตัวติดตั้งเครื่องลูกค้า ----------

var authKeyRe = regexp.MustCompile(`^tskey-[A-Za-z0-9\-]{10,200}$`)

func psQuote(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }

func apiInstaller(w http.ResponseWriter, r *http.Request) {
	var b struct {
		AuthKey, Password    string
		OAuthID, OAuthSecret string
		OAuthClear           bool
	}
	if readBody(r, &b) != nil {
		fail(w, "bad request")
		return
	}
	// บันทึก / ล้าง OAuth client (ลองขอสิทธิ์ก่อนบันทึก)
	if b.OAuthClear {
		cfgMu.Lock()
		cfg.TsOID, cfg.TsOSecret = "", ""
		saveCfg()
		cfgMu.Unlock()
		writeJSON(w, map[string]any{"ok": true})
		return
	}
	if id, sec := strings.TrimSpace(b.OAuthID), strings.TrimSpace(b.OAuthSecret); id != "" {
		cfgMu.Lock()
		if sec == "" || strings.Contains(sec, "••") {
			sec = cfg.TsOSecret
		}
		cfgMu.Unlock()
		if _, err := tsToken(id, sec); err != nil {
			fail(w, err.Error())
			return
		}
		cfgMu.Lock()
		cfg.TsOID, cfg.TsOSecret = id, sec
		saveCfg()
		cfgMu.Unlock()
		if b.Password == "" {
			writeJSON(w, map[string]any{"ok": true, "oauth": true})
			return
		}
	}
	key, pw := strings.TrimSpace(b.AuthKey), strings.TrimSpace(b.Password)
	cfgMu.Lock()
	if key == "" || strings.Contains(key, "••") {
		key = cfg.InstKey
	}
	if pw == "" || strings.Contains(pw, "••") {
		pw = cfg.InstPw
	}
	cfgMu.Unlock()
	manual := key
	key, exp, minted, err := installKey(key)
	if err != nil {
		fail(w, err.Error())
		return
	}
	if !authKeyRe.MatchString(key) {
		fail(w, "Auth key ต้องขึ้นต้นด้วย tskey- (สร้างที่ Tailscale → Settings → Keys)")
		return
	}
	if len(pw) < 8 {
		fail(w, "รหัสผ่าน RustDesk ต้องยาวอย่างน้อย 8 ตัว")
		return
	}
	out, err := buildSetup(key, pw)
	if err != nil {
		fail(w, err.Error())
		return
	}
	dir := filepath.Dir(out)
	// ลบไฟล์แบบเก่า (.ps1/.bat) ถ้ามี
	os.Remove(filepath.Join(dir, "remotedesk-client-setup.ps1"))
	os.Remove(filepath.Join(dir, "install-remotedesk-client.bat"))
	cfgMu.Lock()
	if !minted {
		cfg.InstKey = manual
	}
	cfg.InstPw = pw
	saveCfg()
	cfgMu.Unlock()
	res := map[string]any{"ok": true, "dir": dir, "files": []string{"RemoteDesk-Setup.exe"}, "minted": minted}
	if minted {
		res["keyExp"] = exp.Format(time.RFC3339)
	}
	writeJSON(w, res)
}

// adminAddrs = IP VPN ของเครื่องนี้ + เครื่องผู้ดูแลอื่นในวง (เครื่องลูกส่งข้อมูลระบบให้ทุกเครื่อง)
func adminAddrs() (string, error) {
	admin := ""
	if st, err := tailscaleStatus(); err == nil && st.Self != nil {
		admin = ipv4(st.Self.TailscaleIPs)
	}
	if !adminIPRe.MatchString(admin) {
		return "", fmt.Errorf("เปิด VPN ของเครื่องนี้ก่อน แล้วค่อยสร้างไฟล์ติดตั้ง (เครื่องลูกต้องรู้ที่อยู่เครื่องนี้เพื่อส่งข้อมูลระบบกลับมา)")
	}
	syncMu.Lock()
	sstLoad()
	for ip := range sst.Peers {
		if adminIPRe.MatchString(ip) && ip != admin && len(admin) < 150 {
			admin += "," + ip
		}
	}
	syncMu.Unlock()
	return admin, nil
}

// buildSetup สร้าง RemoteDesk-Setup.exe = ตัวโปรแกรมนี้ + ค่าตั้ง (key, รหัส, ที่อยู่เครื่องผู้ดูแล) ต่อท้าย
func buildSetup(key, pw string) (string, error) {
	return buildSetupNamed(key, pw, "RemoteDesk-Setup.exe")
}

func buildSetupNamed(key, pw, name string) (string, error) {
	return buildSetupFull(key, pw, name, "", false, 0)
}

// buildSetupFull: ตัวติดตั้งที่ถือรหัสงาน ปิดอัปเดตอัตโนมัติ และวันหมดอายุของตัวไฟล์ไปด้วย
func buildSetupFull(key, pw, name, job string, noUpd bool, fileExp int64) (string, error) {
	if runtime.GOOS != "windows" && os.Getenv("REMOTEDESK_ALLOW_SETUP_BUILD") == "" {
		return "", fmt.Errorf("สร้างตัวติดตั้งได้จาก RemoteDesk บน Windows เท่านั้น (ตัวติดตั้งเป็นไฟล์ .exe)")
	}
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	self, err := os.ReadFile(exe)
	if err != nil {
		return "", err
	}
	// ตัดค่าตั้งเดิมออกถ้าไฟล์นี้เองเป็นตัวติดตั้ง
	if i := bytes.LastIndex(self, []byte(ovStart)); i >= 0 && bytes.HasSuffix(self, []byte(ovEnd)) {
		self = self[:i]
	}
	dir := recvDir()
	os.MkdirAll(dir, 0o755)
	out := filepath.Join(dir, name)
	admin, err := adminAddrs()
	if err != nil {
		return "", err
	}
	data := append(append([]byte{}, self...), overlayBytes(setupCfg{AuthKey: key, Password: pw, Admin: admin, Job: job, NoUpd: noUpd, FileExp: fileExp})...)
	if err := os.WriteFile(out, data, 0o700); err != nil {
		return "", fmt.Errorf("บันทึกไฟล์ไม่ได้: %v", err)
	}
	return out, nil
}

// apiPushSetup: ส่งตัวติดตั้งไปเครื่องลูกผ่าน Taildrop แล้วเปิด RustDesk เข้าเครื่องนั้น
// ผู้ใช้ดับเบิลคลิกไฟล์เองในหน้าจอรีโมท (เครื่องลูกไม่รับคำสั่งจากภายนอก)
func apiPushSetup(w http.ResponseWriter, r *http.Request) {
	var b struct{ IP string }
	if readBody(r, &b) != nil || !adminIPRe.MatchString(b.IP) {
		fail(w, "bad request")
		return
	}
	cfgMu.Lock()
	key, pw := cfg.InstKey, cfg.InstPw
	cfgMu.Unlock()
	if k, _, _, err := installKey(key); err != nil {
		fail(w, err.Error())
		return
	} else {
		key = k
	}
	if !authKeyRe.MatchString(key) || len(pw) < 8 {
		fail(w, "ยังไม่ได้ตั้ง Auth key / รหัสผ่าน — ไปที่ ตั้งค่า → ตัวติดตั้งสำหรับเครื่องลูกค้า ก่อน")
		return
	}
	out, err := buildSetup(key, pw) // สร้างใหม่ทุกครั้ง ให้เป็นเวอร์ชันเดียวกับโปรแกรมที่เปิดอยู่
	if err != nil {
		fail(w, err.Error())
		return
	}
	link, err := serveSetupOnce(out)
	if err != nil {
		fail(w, err.Error())
		return
	}
	connected, hid := false, int64(0)
	if c := rustdeskCmd(); c != nil && startDetached(c[0], append(c[1:], "--connect", b.IP)...) == nil {
		connected, hid = true, recordConnect(b.IP)
	}
	writeJSON(w, map[string]any{"ok": true, "connected": connected, "hid": hid, "link": link})
}

// serveSetupOnce เปิดลิงก์ดาวน์โหลดตัวติดตั้งบน IP VPN ของเครื่องนี้ (พอร์ต 47802)
// ใช้ได้ครั้งเดียว หมดอายุ 15 นาที แล้วปิดตัวฟังเอง — วง LAN เข้าไม่ได้ ต้องอยู่ใน VPN และมีรหัสในลิงก์
const dlPort = "47802"

var (
	dlMu sync.Mutex
	dlLn net.Listener
)

func serveSetupOnce(file string) (string, error) {
	st, err := tailscaleStatus()
	if err != nil || st.Self == nil {
		return "", fmt.Errorf("เครื่องนี้ยังไม่ได้เชื่อม VPN")
	}
	ip := ipv4(st.Self.TailscaleIPs)
	if !adminIPRe.MatchString(ip) {
		return "", fmt.Errorf("ไม่พบ IP VPN ของเครื่องนี้")
	}
	rb := make([]byte, 16)
	rand.Read(rb)
	tok := hex.EncodeToString(rb)
	dlMu.Lock()
	defer dlMu.Unlock()
	if dlLn != nil {
		dlLn.Close()
		dlLn = nil
	}
	ln, err := net.Listen("tcp", net.JoinHostPort(ip, dlPort))
	if err != nil {
		return "", fmt.Errorf("เปิดลิงก์ดาวน์โหลดไม่ได้: %v", err)
	}
	dlLn = ln
	var once sync.Once
	stop := func() {
		once.Do(func() {
			dlMu.Lock()
			if dlLn == ln {
				dlLn = nil
			}
			dlMu.Unlock()
			ln.Close()
		})
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if subtle.ConstantTimeCompare([]byte(r.URL.Path), []byte("/"+tok)) != 1 {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "application/octet-stream")
		w.Header().Set("Content-Disposition", `attachment; filename="RemoteDesk-Setup.exe"`)
		w.Header().Set("Cache-Control", "no-store")
		http.ServeFile(w, r, file)
		go func() { time.Sleep(3 * time.Second); stop() }()
	})
	go http.Serve(ln, mux)
	go func() { time.Sleep(15 * time.Minute); stop() }()
	return "http://" + net.JoinHostPort(ip, dlPort) + "/" + tok, nil
}

// apiSetupOnce: สร้างตัวติดตั้งพร้อมใช้สำหรับงานหนึ่งงาน — ฝังกุญแจใช้ได้ครั้งเดียว อายุ 2 ชม.
// ไม่ต้องให้เครื่องลูกโทรกลับมาขอรหัส จึงไม่ต้องพึ่ง Tailscale Funnel
func apiSetupOnce(w http.ResponseWriter, r *http.Request) {
	var b struct{ Name string }
	readBody(r, &b)
	if !tsOAuthSet() {
		fail(w, "ต้องใส่ OAuth client ของ Tailscale ก่อน (ตั้งค่า → สร้างกุญแจ Tailscale ให้อัตโนมัติ) เพราะตัวติดตั้งแบบนี้ต้องสร้างกุญแจใหม่ทุกครั้ง")
		return
	}
	cfgMu.Lock()
	pw := cfg.InstPw
	cfgMu.Unlock()
	if len(pw) < 8 {
		fail(w, "ยังไม่ได้ตั้งรหัสผ่าน RustDesk สำหรับเครื่องลูก — ตั้งที่ตั้งค่า → ตัวติดตั้งเครื่องลูก")
		return
	}
	key, exp, err := tsMintKeyOpt(false, 2*time.Hour) // ใช้ได้เครื่องเดียว หมดอายุใน 2 ชม.
	if err != nil {
		fail(w, err.Error())
		return
	}
	out, err := buildSetupNamed(key, pw, "RemoteDesk-Setup-"+setupSlug(b.Name)+".exe")
	if err != nil {
		fail(w, err.Error())
		return
	}
	writeJSON(w, map[string]any{"ok": true, "dir": filepath.Dir(out), "file": filepath.Base(out), "exp": exp.Format(time.RFC3339)})
}

// ชื่องาน → ชื่อไฟล์ที่ปลอดภัย
func setupSlug(name string) string {
	name = strings.TrimSpace(name)
	var b strings.Builder
	n := 0
	for _, r := range name {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9', r == '-', r == '_':
			b.WriteRune(r)
		case r >= 0x0E00 && r <= 0x0E7F: // ไทย
			b.WriteRune(r)
		case r == ' ':
			b.WriteRune('-')
		}
		n++
		if n >= 40 {
			break
		}
	}
	if b.Len() == 0 {
		return time.Now().Format("20060102-1504")
	}
	return b.String()
}
