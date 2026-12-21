package main

// โหมดตัวติดตั้งเครื่องลูกค้า: RemoteDesk-Setup.exe = RemoteDesk.exe + ค่าตั้ง (auth key, รหัส) ต่อท้ายไฟล์
// เปิดไฟล์ → ขอสิทธิ์ผู้ดูแล (UAC) → หน้าต่างแสดงขั้นตอน → ติดตั้ง Tailscale + RustDesk + ตั้งค่า

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"
)

type setupCfg struct {
	AuthKey  string `json:"k"`
	Password string `json:"p"`
	Admin    string `json:"a,omitempty"`  // Tailscale IP ของเครื่องผู้ดูแล (รับข้อมูลระบบ)
	Pair     string `json:"pu,omitempty"` // ตัวติดตั้งกลาง: ที่อยู่ https ของคอมแอดมิน (Funnel) ไว้แลกรหัสจับคู่เป็นกุญแจ
	Job      string `json:"j,omitempty"`  // รหัสงานที่สร้างไฟล์นี้ (เครื่องลูกส่งกลับมา แอดมินจะได้ตั้งกลุ่ม/ชื่อ/สคริปต์ให้)
	NoUpd    bool   `json:"nu,omitempty"` // ปิดอัปเดตอัตโนมัติบนเครื่องลูก
	FileExp  int64  `json:"fx,omitempty"` // ตัวไฟล์นี้หมดอายุเมื่อไร (unix) — เลยแล้วเปิดไม่ขึ้น
}

const (
	ovStart = "\n--RDSETUP1--"
	ovEnd   = "--RDEND--\n"
)

func readOverlay() *setupCfg {
	exe, err := os.Executable()
	if err != nil {
		return nil
	}
	f, err := os.Open(exe)
	if err != nil {
		return nil
	}
	defer f.Close()
	st, _ := f.Stat()
	n := int64(16384)
	if st.Size() < n {
		n = st.Size()
	}
	buf := make([]byte, n)
	f.ReadAt(buf, st.Size()-n)
	if !bytes.HasSuffix(buf, []byte(ovEnd)) {
		return nil
	}
	i := bytes.LastIndex(buf, []byte(ovStart))
	if i < 0 {
		return nil
	}
	raw, err := base64.StdEncoding.DecodeString(string(buf[i+len(ovStart) : len(buf)-len(ovEnd)]))
	if err != nil {
		return nil
	}
	var c setupCfg
	if json.Unmarshal(raw, &c) != nil || (c.AuthKey == "" && c.Pair == "") {
		return nil
	}
	return &c
}

func overlayBytes(c setupCfg) []byte {
	b, _ := json.Marshal(c)
	return []byte(ovStart + base64.StdEncoding.EncodeToString(b) + ovEnd)
}

// ---------- สถานะการติดตั้ง ----------

type step struct {
	Key    string `json:"key"`
	Status string `json:"status"` // wait | run | ok | skip | fail
	Detail string `json:"detail"`
}

type setupState struct {
	mu       sync.Mutex
	Steps    []*step           `json:"steps"`
	Pct      float64           `json:"pct"` // ความคืบหน้าของขั้นที่กำลังทำ (0-100, -1 = ไม่ทราบ)
	Done     bool              `json:"done"`
	Failed   bool              `json:"failed"`
	Summary  map[string]string `json:"summary"`
	Running  bool              `json:"running"`
	Platform string            `json:"platform"`
	NeedCode bool              `json:"needCode,omitempty"` // ตัวติดตั้งกลาง: รอรหัสจับคู่
}

var ss = &setupState{}

func (s *setupState) reset() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Steps = nil
	for _, k := range []string{"ts_install", "ts_join", "rd_install", "rd_pw", "rd_direct", "inv", "agent"} {
		s.Steps = append(s.Steps, &step{Key: k, Status: "wait"})
	}
	s.Pct, s.Done, s.Failed, s.Summary, s.Running, s.Platform = -1, false, false, nil, true, runtime.GOOS
}

func (s *setupState) set(key, status, detail string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, st := range s.Steps {
		if st.Key == key {
			st.Status, st.Detail = status, detail
		}
	}
	if status != "run" {
		s.Pct = -1
	}
}

func (s *setupState) progress(p float64, detail string, key string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.Pct = p
	for _, st := range s.Steps {
		if st.Key == key {
			st.Detail = detail
		}
	}
}

// ---------- งานแต่ละขั้น ----------

func download(url, dst, key, label string) error {
	res, err := (&http.Client{Timeout: 30 * time.Minute}).Get(url)
	if err != nil {
		return fmt.Errorf("ดาวน์โหลดไม่ได้ (เช็กอินเทอร์เน็ต): %v", err)
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("ดาวน์โหลดไม่ได้: HTTP %d", res.StatusCode)
	}
	f, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer f.Close()
	total := res.ContentLength
	var got int64
	buf := make([]byte, 256<<10)
	last := time.Time{}
	for {
		n, rerr := res.Body.Read(buf)
		if n > 0 {
			if _, werr := f.Write(buf[:n]); werr != nil {
				return werr
			}
			got += int64(n)
			if time.Since(last) > 250*time.Millisecond {
				last = time.Now()
				if total > 0 {
					ss.progress(float64(got)*100/float64(total), fmt.Sprintf("%s %.0f / %.0f MB", label, float64(got)/1e6, float64(total)/1e6), key)
				} else {
					ss.progress(-1, fmt.Sprintf("%s %.0f MB", label, float64(got)/1e6), key)
				}
			}
		}
		if rerr == io.EOF {
			break
		}
		if rerr != nil {
			return fmt.Errorf("ดาวน์โหลดสะดุด: %v", rerr)
		}
	}
	return nil
}

func waitFor(cond func() bool, timeout time.Duration) bool {
	end := time.Now().Add(timeout)
	for time.Now().Before(end) {
		if cond() {
			return true
		}
		time.Sleep(2 * time.Second)
	}
	return cond()
}

func stepTailscaleInstall(tmp string) error {
	if tailscaleBin() != "" {
		ss.set("ts_install", "skip", "มีอยู่แล้วในเครื่อง")
		return nil
	}
	if runtime.GOOS != "windows" {
		return fmt.Errorf("ติดตั้งอัตโนมัติได้เฉพาะ Windows — ติดตั้งจาก tailscale.com/download")
	}
	msi := filepath.Join(tmp, "tailscale.msi")
	if err := download("https://pkgs.tailscale.com/stable/tailscale-setup-latest-amd64.msi", msi, "ts_install", "ดาวน์โหลด"); err != nil {
		return err
	}
	ss.progress(-1, "กำลังติดตั้ง… (1–2 นาที)", "ts_install")
	out, err := run(10*time.Minute, "msiexec.exe", "/i", msi, "/quiet", "/norestart", "TS_UNATTENDEDMODE=always", "TS_NOLAUNCH=yes")
	if err != nil && !strings.Contains(err.Error(), "3010") {
		return fmt.Errorf("ติดตั้ง Tailscale ไม่สำเร็จ: %v %s", err, out)
	}
	if !waitFor(func() bool { return tailscaleBin() != "" }, 60*time.Second) {
		return fmt.Errorf("ติดตั้งแล้วแต่หาโปรแกรม Tailscale ไม่เจอ")
	}
	ss.set("ts_install", "ok", "ติดตั้งแล้ว")
	return nil
}

func stepTailscaleJoin(key string) (string, error) {
	// นาฬิกาเพี้ยนทำให้ TLS ใช้ไม่ได้ Tailscale จะเข้าวงไม่ได้แบบไม่มีข้อความให้ดูเลย
	// บอกตั้งแต่ตรงนี้ ดีกว่าปล่อยให้ลองซ้ำ 6 นาทีแล้วค่อยบอกว่าไม่รู้สาเหตุ
	if e := fixClock(); e != nil {
		return "", e
	}
	ss.progress(-1, "รอเซอร์วิส Tailscale พร้อม…", "ts_join")
	// รอให้ tailscaled ตอบก่อน ไม่ใช่นับเวลาเดาเอา — ไม่งั้น up จะค้างจนหมดเวลาแบบไม่มีข้อความ
	ready := waitFor(func() bool { _, e := tailscaleStatus(); return e == nil }, 90*time.Second)
	ss.progress(-1, "กำลังเชื่อมต่อ…", "ts_join")
	out, err := ts(3*time.Minute, "up", "--authkey="+key, "--unattended")
	setupLog("up", out, err)
	if err != nil {
		// เครื่องที่เคยลง Tailscale มาก่อนมักค้างสถานะเดิมไว้ ทำให้ up เงียบแล้วจบด้วย exit 1
		// ชั้นที่ 1: ล้างสถานะเดิมแล้วเข้าใหม่
		ss.progress(-1, "ล้างสถานะเดิมแล้วลองใหม่…", "ts_join")
		o2, e2 := ts(30*time.Second, "logout")
		setupLog("logout", o2, e2)
		time.Sleep(2 * time.Second)
		out, err = ts(3*time.Minute, "up", "--authkey="+key, "--unattended", "--reset", "--force-reauth")
		setupLog("up --reset --force-reauth", out, err)
	}
	if err != nil {
		// ชั้นที่ 2: ไม่ใส่ --unattended (บางเครื่องปฏิเสธแฟล็กนี้เงียบๆ)
		ss.progress(-1, "ลองอีกแบบ…", "ts_join")
		out, err = ts(3*time.Minute, "up", "--authkey="+key, "--reset", "--force-reauth")
		setupLog("up --reset --force-reauth (ไม่มี --unattended)", out, err)
	}
	if err != nil && runtime.GOOS == "windows" {
		// ชั้นที่ 3: ถอน Tailscale แล้วลงใหม่ให้เอง — เป็นสิ่งที่ช่างต้องไปนั่งทำมืออยู่ดี
		ss.progress(-1, "ถอน Tailscale แล้วติดตั้งใหม่… (2–3 นาที)", "ts_join")
		if e := tsReinstall(); e != nil {
			setupLog("reinstall", "", e)
		} else {
			waitFor(func() bool { _, e := tailscaleStatus(); return e == nil }, 90*time.Second)
			out, err = ts(3*time.Minute, "up", "--authkey="+key, "--unattended")
			setupLog("up หลังติดตั้งใหม่", out, err)
		}
	}
	if err != nil {
		return "", joinErr(out, err, ready)
	}
	var ip string
	waitFor(func() bool {
		st, e := tailscaleStatus()
		if e == nil && st.BackendState == "Running" && st.Self != nil {
			ip = ipv4(st.Self.TailscaleIPs)
		}
		return ip != ""
	}, 60*time.Second)
	if ip == "" {
		return "", fmt.Errorf("เชื่อมต่อแล้วแต่ยังไม่ได้ IP จาก Tailscale — เช็กว่าเน็ตเครื่องนี้ออกอินเทอร์เน็ตได้ แล้วกดลองอีกครั้ง")
	}
	ss.set("ts_join", "ok", "IP VPN "+ip)
	return ip, nil
}

// clockSkew: นาฬิกาเครื่องนี้ต่างจากเวลาจริงเท่าไร (บวก = เครื่องช้ากว่าจริง)
// ใช้ HTTP ธรรมดาอ่านหัว Date เพราะถ้านาฬิกาเพี้ยนมาก HTTPS จะใช้ไม่ได้เสียเอง
func clockSkew() (time.Duration, error) {
	return clockSkewAt("http://www.msftconnecttest.com/connecttest.txt")
}

func clockSkewAt(url string) (time.Duration, error) {
	req, err := http.NewRequest("HEAD", url, nil)
	if err != nil {
		return 0, err
	}
	res, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)
	if err != nil {
		return 0, err
	}
	defer res.Body.Close()
	d := res.Header.Get("Date")
	if d == "" {
		return 0, fmt.Errorf("คำตอบไม่มีเวลา")
	}
	t, err := http.ParseTime(d)
	if err != nil {
		return 0, err
	}
	return t.Sub(time.Now()), nil
}

func absDur(d time.Duration) time.Duration {
	if d < 0 {
		return -d
	}
	return d
}

// fixClock: เช็กนาฬิกาก่อนเข้าวง ถ้าเพี้ยนเกิน 5 นาทีก็สั่งซิงก์ใหม่ให้เลย
// คืน error เฉพาะตอนที่แก้ไม่ได้จริงๆ เพื่อให้ขั้นเข้าวงบอกสาเหตุได้ถูก
func fixClock() error {
	skew, err := clockSkew()
	if err != nil {
		setupLog("เช็กนาฬิกา", "", err) // เช็กไม่ได้ก็อย่าขวางการติดตั้ง
		return nil
	}
	setupLog("เช็กนาฬิกา", "ต่างจากเวลาจริง "+skew.Round(time.Second).String(), nil)
	if absDur(skew) < 5*time.Minute {
		return nil
	}
	if runtime.GOOS != "windows" {
		return fmt.Errorf("นาฬิกาเครื่องนี้เพี้ยนไป %s ต้องตั้งเวลาให้ตรงก่อน", skew.Round(time.Minute))
	}
	ss.progress(-1, "นาฬิกาเครื่องเพี้ยน กำลังตั้งเวลาใหม่…", "ts_join")
	o1, e1 := run(60*time.Second, "net", "start", "w32time")
	setupLog("เปิดบริการเวลา", o1, e1)
	o2, e2 := run(90*time.Second, "w32tm", "/resync", "/force")
	setupLog("ซิงก์เวลา", o2, e2)
	time.Sleep(3 * time.Second)
	skew2, err2 := clockSkew()
	if err2 == nil {
		setupLog("เช็กนาฬิกาอีกครั้ง", "ต่างจากเวลาจริง "+skew2.Round(time.Second).String(), nil)
		if absDur(skew2) < 5*time.Minute {
			return nil
		}
		skew = skew2
	}
	return fmt.Errorf("นาฬิกาเครื่องนี้ผิดไป %s (ตอนนี้เครื่องคิดว่าเป็น %s) — Tailscale จะเข้าเครือข่ายไม่ได้จนกว่าเวลาจะตรง ให้เปิด ตั้งค่า → เวลาและภาษา → วันที่และเวลา แล้วกด \"ซิงค์ทันที\" หรือตั้งเวลาเอง แล้วเปิดไฟล์ติดตั้งนี้ใหม่",
		skew.Round(time.Minute), time.Now().Format("2/1/2006 15:04"))
}

// tsReinstall ถอน Tailscale ออกแล้วลงใหม่ ใช้เมื่อสถานะเดิมค้างจนเข้าวงไม่ได้
func tsReinstall() error {
	bin := tailscaleBin()
	if bin == "" {
		return fmt.Errorf("หาโปรแกรม Tailscale ไม่เจอ")
	}
	// ถอนด้วย msiexec ผ่านรหัสผลิตภัณฑ์ที่หาจากรีจิสทรี ไม่ต้องรู้เวอร์ชันล่วงหน้า
	ps := `Get-ChildItem HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall,HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall -EA 0 |
	  ForEach-Object { $p=Get-ItemProperty $_.PSPath -EA 0; if ($p.DisplayName -like 'Tailscale*') { $_.PSChildName } }`
	out, err := run(60*time.Second, "powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", ps)
	setupLog("หารหัสถอน Tailscale", out, err)
	for _, code := range strings.Fields(out) {
		if !strings.HasPrefix(code, "{") {
			continue
		}
		o, e := run(10*time.Minute, "msiexec.exe", "/x", code, "/quiet", "/norestart")
		setupLog("ถอน "+code, o, e)
	}
	waitFor(func() bool { return tailscaleBin() == "" }, 90*time.Second)
	tmp, _ := os.MkdirTemp("", "remotedesk-ts-")
	defer os.RemoveAll(tmp)
	msi := filepath.Join(tmp, "tailscale.msi")
	if err := download("https://pkgs.tailscale.com/stable/tailscale-setup-latest-amd64.msi", msi, "ts_join", "ดาวน์โหลด Tailscale ใหม่"); err != nil {
		return err
	}
	o, e := run(10*time.Minute, "msiexec.exe", "/i", msi, "/quiet", "/norestart", "TS_UNATTENDEDMODE=always", "TS_NOLAUNCH=yes")
	setupLog("ติดตั้ง Tailscale ใหม่", o, e)
	if e != nil && !strings.Contains(e.Error(), "3010") {
		return fmt.Errorf("ติดตั้ง Tailscale ใหม่ไม่สำเร็จ: %v %s", e, o)
	}
	if !waitFor(func() bool { return tailscaleBin() != "" }, 90*time.Second) {
		return fmt.Errorf("ติดตั้งใหม่แล้วแต่หาโปรแกรมไม่เจอ")
	}
	return nil
}

// setupLog เก็บทุกคำสั่งกับผลลัพธ์ไว้ในไฟล์ เผื่อหน้าจอบอกไม่พอ จะได้ตามเก็บทีหลังได้
func setupLog(what, out string, err error) {
	d := invDir
	if runtime.GOOS != "windows" {
		d = os.TempDir()
	}
	os.MkdirAll(d, 0o755)
	f, e := os.OpenFile(filepath.Join(d, "setup.log"), os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o644)
	if e != nil {
		return
	}
	defer f.Close()
	fmt.Fprintf(f, "%s | %s | err=%v | out=%q\n", time.Now().Format("2006-01-02 15:04:05"), what, err, out)
}

// tsDiag อ่านสถานะ Tailscale มาประกอบข้อความ ตอนที่ตัวคำสั่งเองไม่ยอมบอกอะไร
func tsDiag() string {
	var p []string
	if v, _ := ts(10*time.Second, "version"); v != "" {
		p = append(p, "เวอร์ชัน "+strings.SplitN(strings.TrimSpace(v), "\n", 2)[0])
	}
	st, err := tailscaleStatus()
	switch {
	case err != nil:
		p = append(p, "อ่านสถานะไม่ได้")
	case st == nil:
		p = append(p, "ไม่มีสถานะ")
	default:
		p = append(p, "สถานะ "+st.BackendState)
		if st.Self != nil && st.Self.HostName != "" {
			p = append(p, "ชื่อโหนด "+st.Self.HostName)
		}
	}
	if len(p) == 0 {
		return ""
	}
	return strings.Join(p, " · ")
}

// joinErr: แปลงความผิดพลาดของ tailscale up เป็นข้อความที่อ่านรู้เรื่องเสมอ
// ห้ามคืนข้อความว่าง เพราะหน้าจอจะขึ้นแค่ "เข้าร่วมเครือข่ายไม่สำเร็จ:" แล้วไม่มีใครรู้ว่าต้องทำอะไร
func joinErr(out string, err error, ready bool) error {
	msg := strings.TrimSpace(out)
	if len(msg) > 300 {
		msg = msg[:300] + "…"
	}
	low := strings.ToLower(msg)
	switch {
	case strings.Contains(low, "invalid key"), strings.Contains(low, "expired"), strings.Contains(low, "unauthorized"):
		return fmt.Errorf("กุญแจในไฟล์ติดตั้งนี้ใช้ไม่ได้แล้ว (ถูกใช้ครบจำนวนเครื่อง ถูกเพิกถอน หรือหมดอายุ) — ขอไฟล์ติดตั้งใหม่จากช่าง · Tailscale: %s", msg)
	case strings.Contains(low, "requires sign-in"), strings.Contains(low, "logged out"), strings.Contains(low, "needs login"):
		return fmt.Errorf("กุญแจไม่ถูกรับ ต้องล็อกอินเอง — ขอไฟล์ติดตั้งใหม่จากช่าง · Tailscale: %s", msg)
	}
	if msg == "" { // คำสั่งไม่พูดอะไรเลย ต้องบอกสาเหตุที่เป็นไปได้แทน
		if errors.Is(err, context.DeadlineExceeded) {
			if !ready {
				return errors.New("เซอร์วิส Tailscale ไม่ยอมเริ่มทำงาน — รีสตาร์ตเครื่องนี้แล้วเปิดไฟล์ติดตั้งอีกครั้ง ถ้ายังไม่ได้ให้ปิดโปรแกรมแอนตี้ไวรัสชั่วคราวแล้วลองใหม่")
			}
			return errors.New("เชื่อมต่อนานเกิน 3 นาทีแล้วยังไม่สำเร็จ — เน็ตเครื่องนี้น่าจะถูกบล็อก (ไฟร์วอลล์บริษัท หรือเน็ตมือถือสัญญาณอ่อน) ลองเปลี่ยนเน็ตแล้วกดลองอีกครั้ง")
		}
		d := tsDiag()
		if d != "" {
			d = " · " + d
		}
		return fmt.Errorf("Tailscale ปฏิเสธคำสั่งโดยไม่แจ้งสาเหตุ (%v)%s — ลองถอนและติดตั้ง Tailscale ใหม่ให้แล้วแต่ยังไม่ผ่าน ให้รีสตาร์ตเครื่องนี้แล้วเปิดไฟล์ติดตั้งอีกครั้ง ถ้ายังไม่ได้ส่งไฟล์ C:\\ProgramData\\RemoteDesk\\setup.log ให้ช่าง", err, d)
	}
	return fmt.Errorf("เข้าร่วมเครือข่ายไม่สำเร็จ: %s", msg)
}

var rdAssetRe = regexp.MustCompile(`^rustdesk-[\d.]+-x86_64\.exe$`)

func stepRustDeskInstall(tmp string) error {
	if rustdeskCmd() != nil {
		ss.set("rd_install", "skip", "มีอยู่แล้วในเครื่อง")
		return nil
	}
	if runtime.GOOS != "windows" {
		return fmt.Errorf("ติดตั้งอัตโนมัติได้เฉพาะ Windows — ติดตั้งจาก rustdesk.com/download")
	}
	ss.progress(-1, "หาเวอร์ชันล่าสุด…", "rd_install")
	res, err := (&http.Client{Timeout: 30 * time.Second}).Get("https://api.github.com/repos/rustdesk/rustdesk/releases/latest")
	if err != nil {
		return fmt.Errorf("ต่อ GitHub ไม่ได้: %v", err)
	}
	var rel struct {
		Tag    string `json:"tag_name"`
		Assets []struct {
			Name string `json:"name"`
			URL  string `json:"browser_download_url"`
		} `json:"assets"`
	}
	json.NewDecoder(res.Body).Decode(&rel)
	res.Body.Close()
	url, name := "", ""
	for _, a := range rel.Assets {
		if rdAssetRe.MatchString(a.Name) {
			url, name = a.URL, a.Name
			break
		}
	}
	if url == "" {
		return fmt.Errorf("หาไฟล์ติดตั้ง RustDesk ไม่เจอ")
	}
	exe := filepath.Join(tmp, name)
	if err := download(url, exe, "rd_install", "ดาวน์โหลด "+rel.Tag); err != nil {
		return err
	}
	ss.progress(-1, "กำลังติดตั้ง… (ไม่เกิน 2 นาที)", "rd_install")
	if err := startDetached(exe, "--silent-install"); err != nil {
		return err
	}
	if !waitFor(func() bool { return rustdeskCmd() != nil }, 3*time.Minute) {
		return fmt.Errorf("ติดตั้ง RustDesk ไม่เสร็จภายใน 3 นาที")
	}
	time.Sleep(10 * time.Second) // รอเซอร์วิส RustDesk เริ่ม
	ss.set("rd_install", "ok", "ติดตั้งแล้ว "+rel.Tag)
	return nil
}

func stepRustDeskPassword(pw string) error {
	ss.progress(-1, "กำลังตั้งรหัส…", "rd_pw")
	out, err := rd(30*time.Second, "--password", pw)
	if err != nil {
		return fmt.Errorf("ตั้งรหัสไม่สำเร็จ: %v %s", err, out)
	}
	ss.set("rd_pw", "ok", "ตั้งรหัสถาวรแล้ว")
	return nil
}

var (
	optionsRe = regexp.MustCompile(`(?m)^\[options\][ \t]*\r?$`)
)

// enableDirectIP เปิด Direct IP และให้สิทธิ์รีโมทแบบ Full (คุมได้ทุกอย่าง) ในไฟล์ค่าตั้ง RustDesk
func enableDirectIP(path string) error {
	os.MkdirAll(filepath.Dir(path), 0o755)
	b, _ := os.ReadFile(path)
	t := string(b)
	t = setRDOption(t, "direct-server", "Y")
	t = setRDOption(t, "access-mode", "full")
	return os.WriteFile(path, []byte(t), 0o644) // UTF-8 ไม่มี BOM
}

// setRDOption ตั้งค่า key = 'val' ใต้ [options] (แก้ของเดิม หรือเพิ่มใหม่)
func setRDOption(t, key, val string) string {
	line := key + " = '" + val + "'"
	keyRe := regexp.MustCompile(`(?m)^` + regexp.QuoteMeta(key) + `\s*=.*$`)
	switch {
	case keyRe.MatchString(t):
		return keyRe.ReplaceAllLiteralString(t, line)
	case optionsRe.MatchString(t):
		return optionsRe.ReplaceAllLiteralString(t, "[options]\n"+line)
	default:
		t = strings.TrimRight(t, "\r\n \t")
		if t != "" {
			t += "\n\n"
		}
		return t + "[options]\n" + line + "\n"
	}
}

func stepDirectIP() error {
	ss.progress(-1, "กำลังตั้งค่า…", "rd_direct")
	var paths []string
	if runtime.GOOS == "windows" {
		paths = append(paths, `C:\Windows\ServiceProfiles\LocalService\AppData\Roaming\RustDesk\config\RustDesk2.toml`)
		run(30*time.Second, "net", "stop", "RustDesk")
	}
	if d, err := os.UserConfigDir(); err == nil {
		name := "RustDesk"
		if runtime.GOOS != "windows" {
			name = "rustdesk"
		}
		paths = append(paths, filepath.Join(d, name, "config", "RustDesk2.toml"))
		if runtime.GOOS != "windows" {
			paths[len(paths)-1] = filepath.Join(d, name, "RustDesk2.toml")
		}
	}
	var lastErr error
	okCount := 0
	for _, p := range paths {
		if err := enableDirectIP(p); err != nil {
			lastErr = err
		} else {
			okCount++
		}
	}
	if runtime.GOOS == "windows" {
		run(30*time.Second, "net", "start", "RustDesk")
	}
	if okCount == 0 {
		return fmt.Errorf("เขียนค่าตั้งไม่ได้: %v", lastErr)
	}
	ss.set("rd_direct", "ok", "เปิด Direct IP + สิทธิ์ Full แล้ว")
	return nil
}

func runSetup(c *setupCfg) {
	ss.reset()
	tmp, _ := os.MkdirTemp("", "remotedesk-setup-")
	defer os.RemoveAll(tmp)
	fail := func(key string, err error) {
		ss.set(key, "fail", err.Error())
		ss.mu.Lock()
		ss.Failed, ss.Running = true, false
		ss.mu.Unlock()
	}
	ss.set("ts_install", "run", "")
	if err := stepTailscaleInstall(tmp); err != nil {
		fail("ts_install", err)
		return
	}
	ss.set("ts_join", "run", "")
	ip, err := stepTailscaleJoin(c.AuthKey)
	if err != nil {
		fail("ts_join", err)
		return
	}
	ss.set("rd_install", "run", "")
	if err := stepRustDeskInstall(tmp); err != nil {
		fail("rd_install", err)
		return
	}
	ss.set("rd_pw", "run", "")
	if err := stepRustDeskPassword(c.Password); err != nil {
		fail("rd_pw", err)
		return
	}
	ss.set("rd_direct", "run", "")
	if err := stepDirectIP(); err != nil {
		fail("rd_direct", err)
		return
	}
	ss.set("inv", "run", "")
	if c.Job != "" { // บอกแอดมินว่าเครื่องนี้มาจากงานไหน จะได้ตั้งกลุ่ม/ชื่อ/สคริปต์ให้
		os.MkdirAll(invDir, 0o755)
		os.WriteFile(filepath.Join(invDir, "job"), []byte(c.Job), 0o644)
	}
	if c.NoUpd { // ไม่ให้เครื่องนี้อัปเดตเอง
		os.MkdirAll(invDir, 0o755)
		os.WriteFile(filepath.Join(invDir, "noautoupdate"), []byte("1"), 0o644)
	}
	stepInventory(c.Admin) // ไม่สำเร็จก็ไม่ถือว่าติดตั้งล้มเหลว
	removeHelpShortcuts()  // ไม่ใช้ปุ่มแจ้งปัญหาแล้ว: ลบไอคอนรุ่นก่อนออก (ถ้ามี)
	stepAgentSvc(c.Admin)  // ตัวรับคำสั่ง: รับสคริปต์จากผู้ดูแล + อัปเดตตัวเอง
	host, _ := os.Hostname()
	id, _ := rd(15*time.Second, "--get-id")
	ss.mu.Lock()
	ss.Summary = map[string]string{"name": host, "ip": ip, "id": strings.TrimSpace(id)}
	ss.Done, ss.Running = true, false
	ss.mu.Unlock()
}

// ---------- หน้าต่างตัวติดตั้ง ----------

func setupMain(c *setupCfg) {
	if c.FileExp > 0 && time.Now().Unix() > c.FileExp {
		setupExpired(time.Unix(c.FileExp, 0))
		return
	}
	args := os.Args[1:]
	var port, tok string
	for i := 0; i+1 < len(args); i++ {
		switch args[i] {
		case "--port":
			port = args[i+1]
		case "--token":
			tok = args[i+1]
		}
	}
	if port == "" {
		// รอบแรก (สิทธิ์ผู้ใช้ปกติ): จองพอร์ต แล้วเปิดตัวเองใหม่แบบผู้ดูแล
		ln, err := net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			return
		}
		port = fmt.Sprint(ln.Addr().(*net.TCPAddr).Port)
		ln.Close()
		tok = randHex(16)
		if !isAdmin() {
			if relaunchAsAdmin("--port " + port + " --token " + tok) {
				// เปิดหน้าต่างเมื่อตัวที่มีสิทธิ์ผู้ดูแลพร้อม (ผู้ใช้อาจใช้เวลากด Yes)
				url := "http://127.0.0.1:" + port + "/setup.html#t=" + tok
				if waitFor(func() bool {
					c, err := net.DialTimeout("tcp", "127.0.0.1:"+port, time.Second)
					if err == nil {
						c.Close()
					}
					return err == nil
				}, 3*time.Minute) {
					openAppSize(url, "860,620")
				}
				return
			}
			// ถ้าขอสิทธิ์ไม่ได้ ทำต่อแบบไม่มีสิทธิ์ (บางขั้นอาจไม่ผ่าน)
		}
		go func() {
			time.Sleep(500 * time.Millisecond)
			if os.Getenv("REMOTEDESK_NO_OPEN") == "" {
				openAppSize("http://127.0.0.1:"+port+"/setup.html#t="+tok, "860,620")
			} else {
				fmt.Println("SETUP http://127.0.0.1:" + port + "/setup.html#t=" + tok)
			}
		}()
	}
	token = tok
	sub, _ := fs.Sub(webFS, "web")
	mux := http.NewServeMux()
	mux.Handle("/", http.FileServer(http.FS(sub)))
	mux.HandleFunc("/api/setup/state", guard(func(w http.ResponseWriter, r *http.Request) {
		ss.mu.Lock()
		defer ss.mu.Unlock()
		writeJSON(w, ss)
	}))
	var pairing sync.Mutex
	mux.HandleFunc("/api/setup/pair", guard(func(w http.ResponseWriter, r *http.Request) {
		var b struct{ Code string }
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		if !pairing.TryLock() {
			fail(w, "กำลังตรวจรหัสอยู่")
			return
		}
		defer pairing.Unlock()
		if c.AuthKey != "" || c.Pair == "" {
			writeJSON(w, map[string]any{"ok": true})
			return
		}
		got, err := pairRedeemAny(c.Pair, b.Code)
		if err != nil {
			fail(w, err.Error())
			return
		}
		c.AuthKey, c.Password, c.Admin = got.AuthKey, got.Password, got.Admin
		ss.mu.Lock()
		ss.NeedCode = false
		ss.mu.Unlock()
		go runSetup(c)
		writeJSON(w, map[string]any{"ok": true})
	}))
	mux.HandleFunc("/api/setup/retry", guard(func(w http.ResponseWriter, r *http.Request) {
		ss.mu.Lock()
		running := ss.Running
		ss.mu.Unlock()
		if !running && c.AuthKey != "" {
			go runSetup(c)
		}
		writeJSON(w, map[string]any{"ok": true})
	}))
	mux.HandleFunc("/api/ping", guard(apiPing))
	mux.HandleFunc("/api/quit", guard(apiQuit))
	ln, err := net.Listen("tcp", "127.0.0.1:"+port)
	if err != nil {
		return
	}
	pingMu.Lock()
	lastPing = time.Now().Add(2 * time.Minute)
	pingMu.Unlock()
	if c.AuthKey != "" {
		go runSetup(c)
	} else {
		ss.mu.Lock()
		ss.NeedCode, ss.Platform = true, runtime.GOOS
		ss.mu.Unlock()
	}
	// ปิดเองเมื่อเสร็จและหน้าต่างถูกปิด หรือค้างนานเกิน 30 นาที
	go func() {
		for range time.Tick(5 * time.Second) {
			pingMu.Lock()
			idle := time.Since(lastPing)
			pingMu.Unlock()
			ss.mu.Lock()
			running := ss.Running
			ss.mu.Unlock()
			if (!running && idle > 30*time.Second) || idle > 30*time.Minute {
				selfDeleteIfDone()
				os.Exit(0)
			}
		}
	}()
	http.Serve(ln, mux)
}

// selfDeleteIfDone ลบไฟล์ตัวติดตั้งทิ้งหลังติดตั้งสำเร็จ (ในไฟล์มี auth key กับรหัสผ่าน ไม่ควรค้างในเครื่องลูกค้า)
func selfDeleteIfDone() {
	ss.mu.Lock()
	done := ss.Done
	ss.mu.Unlock()
	if !done || runtime.GOOS != "windows" {
		return
	}
	if exe, err := os.Executable(); err == nil {
		deleteLater(exe)
	}
}

// setupExpired: ไฟล์ติดตั้งเลยวันหมดอายุที่ช่างกำหนดไว้ — ไม่ให้ลงต่อ
func setupExpired(at time.Time) {
	msg := "ไฟล์ติดตั้งนี้หมดอายุแล้ว (" + at.Format("2/1/2006 15:04") + ")\n\nติดต่อช่างเพื่อขอไฟล์ใหม่"
	if runtime.GOOS == "windows" {
		exec.Command("mshta", "javascript:alert("+strconv.Quote(msg)+");close()").Run()
		return
	}
	fmt.Fprintln(os.Stderr, msg)
}
