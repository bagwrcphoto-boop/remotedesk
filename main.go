// RemoteDesk — หน้าควบคุมรีโมทข้ามไซต์งาน
// ใช้ Tailscale (เชื่อมเครือข่ายข้ามไซต์) + RustDesk (คุมหน้าจอ)
// ตัวโปรแกรมเปิดเว็บเซิร์ฟเวอร์เฉพาะในเครื่อง (127.0.0.1) แล้วเปิดหน้าต่างแอปขึ้นมา
package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"math/big"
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

//go:embed web
var webFS embed.FS

const port = 47800

var (
	token    string
	cfgMu    sync.Mutex
	cfg      config
	lastPing = time.Now()
	pingMu   sync.Mutex
)

const appVersion = "1.54.0"

type label struct {
	Name    string `json:"name,omitempty"`
	Group   string `json:"group,omitempty"` // แบบเก่า (ชื่อกลุ่ม) — ย้ายไปเป็น GroupID ตอนโหลด
	GroupID string `json:"groupId,omitempty"`
	Note    string `json:"note,omitempty"`
}

type config struct {
	Token      string              `json:"token"`
	Password   string              `json:"password"`
	Lang       string              `json:"lang"`
	Labels     map[string]label    `json:"labels,omitempty"` // key = Tailscale IP ของเครื่อง
	Line       lineCfg             `json:"line"`
	Telegram   tgCfg               `json:"telegram"`
	Notify     map[string]bool     `json:"notify,omitempty"`     // เรื่องที่เปิดแจ้งเตือน (ว่าง = ค่าเริ่มต้น)
	NotifyNum  map[string]int      `json:"notifyNum,omitempty"`  // เกณฑ์ตัวเลขที่ปรับเอง
	NotifyDeny []string            `json:"notifyDeny,omitempty"` // ชื่อโปรแกรมที่ห้ามมีบนเครื่องลูก
	NotifyMute int64               `json:"notifyMute,omitempty"` // ปิดเสียงแจ้งเตือนถึงเวลานี้ (unix)
	Watch      map[string]bool     `json:"watch,omitempty"`      // เครื่องที่ให้แจ้งเตือนเวลาหลุด
	Groups     []group             `json:"groups,omitempty"`
	InstKey    string              `json:"instKey,omitempty"` // จำไว้สร้างตัวติดตั้งครั้งต่อไป (ไฟล์นี้อ่านได้เฉพาะผู้ใช้)
	InstPw     string              `json:"instPw,omitempty"`
	TsOID      string              `json:"tsOid,omitempty"`     // OAuth client สำหรับสร้างกุญแจเอง
	TsOSecret  string              `json:"tsOsecret,omitempty"` // อยู่ในไฟล์ตั้งค่าของผู้ใช้เท่านั้น ไม่ส่งกลับหน้าเว็บ
	MobileOn   bool                `json:"mobileOn,omitempty"`  // เปิดให้ดูจากมือถือ (ผ่าน VPN)
	MobileKey  string              `json:"mobileKey,omitempty"` // รหัสลับในลิงก์มือถือ
	PairOn     bool                `json:"pairOn,omitempty"`    // ลิงก์ดาวน์โหลดเครื่องลูก (Tailscale Funnel) + รหัสจับคู่
	Merged     map[string]mergeRec `json:"merged,omitempty"`
	Omada      omadaCfg            `json:"omada"` // IP เก่า → เครื่องปัจจุบัน (ลง Tailscale ใหม่)
	Ruijie     ruijieCfg           `json:"ruijie,omitempty"`
}

func cfgPath() string {
	d, err := os.UserConfigDir()
	if err != nil {
		d = "."
	}
	return filepath.Join(d, "RemoteDesk", "config.json")
}

func loadCfg() {
	b, err := os.ReadFile(cfgPath())
	if err == nil {
		json.Unmarshal(b, &cfg)
	}
	if migrateGroups() {
		saveCfg()
	}
}

func saveCfg() {
	p := cfgPath()
	os.MkdirAll(filepath.Dir(p), 0o700)
	b, _ := json.MarshalIndent(cfg, "", "  ")
	os.WriteFile(p, b, 0o600)
}

func randHex(n int) string {
	b := make([]byte, n)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// ---------- หาโปรแกรม Tailscale / RustDesk ----------

func firstExisting(paths ...string) string {
	for _, p := range paths {
		if p == "" {
			continue
		}
		if filepath.IsAbs(p) {
			if _, err := os.Stat(p); err == nil {
				return p
			}
		} else if lp, err := exec.LookPath(p); err == nil {
			return lp
		}
	}
	return ""
}

func tailscaleBin() string {
	switch runtime.GOOS {
	case "windows":
		return firstExisting(`C:\Program Files\Tailscale\tailscale.exe`, "tailscale.exe")
	case "darwin":
		return firstExisting("/Applications/Tailscale.app/Contents/MacOS/Tailscale", "/usr/local/bin/tailscale", "/opt/homebrew/bin/tailscale", "tailscale")
	default:
		return firstExisting("tailscale")
	}
}

// rustdeskCmd คืนคำสั่งเรียก RustDesk (Linux แบบ Flatpak ต้องเรียกผ่าน flatpak run)
func rustdeskCmd() []string {
	switch runtime.GOOS {
	case "windows":
		if p := firstExisting(`C:\Program Files\RustDesk\rustdesk.exe`, "rustdesk.exe"); p != "" {
			return []string{p}
		}
	case "darwin":
		if p := firstExisting("/Applications/RustDesk.app/Contents/MacOS/RustDesk", "rustdesk"); p != "" {
			return []string{p}
		}
	default:
		if p := firstExisting("rustdesk"); p != "" {
			return []string{p}
		}
		if fp := firstExisting("flatpak"); fp != "" {
			if exec.Command(fp, "info", "com.rustdesk.RustDesk").Run() == nil {
				return []string{fp, "run", "com.rustdesk.RustDesk"}
			}
		}
	}
	return nil
}

func runIn(dir string, timeout time.Duration, name string, args ...string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	c := exec.CommandContext(ctx, name, args...)
	c.Dir = dir
	hide(c)
	var out bytes.Buffer
	c.Stdout, c.Stderr = &out, &out
	err := c.Run()
	return strings.TrimSpace(out.String()), err
}

func run(timeout time.Duration, name string, args ...string) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	c := exec.CommandContext(ctx, name, args...)
	hide(c)
	var out bytes.Buffer
	c.Stdout, c.Stderr = &out, &out
	err := c.Run()
	return strings.TrimSpace(out.String()), err
}

func ts(timeout time.Duration, args ...string) (string, error) {
	b := tailscaleBin()
	if b == "" {
		return "", errors.New("ยังไม่ได้ติดตั้ง Tailscale")
	}
	return run(timeout, b, args...)
}

func rd(timeout time.Duration, args ...string) (string, error) {
	c := rustdeskCmd()
	if c == nil {
		return "", errors.New("ยังไม่ได้ติดตั้ง RustDesk")
	}
	return run(timeout, c[0], append(c[1:], args...)...)
}

// startDetached เปิดโปรแกรมแล้วปล่อยไว้ ไม่รอให้ปิด
func startDetached(name string, args ...string) error {
	c := exec.Command(name, args...)
	hide(c)
	if err := c.Start(); err != nil {
		return err
	}
	go c.Wait()
	return nil
}

// ---------- ข้อมูล Tailscale ----------

type tsNode struct {
	HostName     string
	DNSName      string
	OS           string
	TailscaleIPs []string
	Online       bool
	LastSeen     string
	CurAddr      string
	Relay        string
	TxBytes      int64
	RxBytes      int64
	Created      string // เวลาที่เครื่องเข้าวง Tailscale ครั้งแรก
}

type tsStatus struct {
	BackendState string
	AuthURL      string
	Self         *tsNode
	Peer         map[string]*tsNode
}

func tailscaleStatus() (*tsStatus, error) {
	out, err := ts(8*time.Second, "status", "--json")
	if out == "" && err != nil {
		return nil, err
	}
	var st tsStatus
	if e := json.Unmarshal([]byte(out), &st); e != nil {
		return nil, fmt.Errorf("อ่านสถานะ Tailscale ไม่ได้: %v", e)
	}
	// ตัวรับทราฟฟิกของ Tailscale Funnel (ลิงก์ดาวน์โหลดเครื่องลูก) โผล่เป็น peer ด้วย — ไม่ใช่เครื่องในวง ตัดทิ้ง
	for k, p := range st.Peer {
		if p != nil && strings.EqualFold(p.HostName, "funnel-ingress-node") {
			delete(st.Peer, k)
		}
	}
	return &st, nil
}

func ipv4(ips []string) string {
	for _, ip := range ips {
		if strings.Count(ip, ".") == 3 {
			return ip
		}
	}
	if len(ips) > 0 {
		return ips[0]
	}
	return ""
}

func lanIPs() []string {
	res := []string{}
	_, cgnat, _ := net.ParseCIDR("100.64.0.0/10")
	ifs, _ := net.Interfaces()
	for _, ifc := range ifs {
		if ifc.Flags&net.FlagUp == 0 || ifc.Flags&net.FlagLoopback != 0 {
			continue
		}
		addrs, _ := ifc.Addrs()
		for _, a := range addrs {
			ipn, ok := a.(*net.IPNet)
			if !ok || ipn.IP.To4() == nil || !ipn.IP.IsPrivate() || cgnat.Contains(ipn.IP) {
				continue
			}
			res = append(res, ipn.IP.String())
		}
	}
	return res
}

// ---------- HTTP ----------

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, msg string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(400)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}

// needSession = ต้อง Login root ก่อน (เฉพาะโปรแกรมผู้ดูแล — ตัวติดตั้งเครื่องลูกไม่ต้อง)
var needSession bool

// guard กันเว็บอื่นในเครื่องยิงคำสั่งเข้ามา: ต้องเป็น 127.0.0.1 และมี token ถูก
func guard(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		host, _, _ := net.SplitHostPort(r.Host)
		if host != "127.0.0.1" && host != "localhost" {
			http.Error(w, "forbidden", 403)
			return
		}
		if r.Header.Get("X-Token") != token {
			http.Error(w, "forbidden", 403)
			return
		}
		if needSession && r.URL.Path != "/api/auth" && !sessValid(r.Header.Get("X-Session")) {
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.WriteHeader(401)
			w.Write([]byte(`{"error":"login"}`))
			return
		}
		next(w, r)
		if r.Method == http.MethodPost {
			kickSync()
		}
	}
}

func readBody(r *http.Request, v any) error {
	return json.NewDecoder(io.LimitReader(r.Body, 1<<16)).Decode(v)
}

func apiStatus(w http.ResponseWriter, r *http.Request) {
	host, _ := os.Hostname()
	res := map[string]any{
		"hostname": host,
		"version":  appVersion,
		"os":       runtime.GOOS,
		"lan":      lanIPs(),
	}
	tsInfo := map[string]any{"installed": tailscaleBin() != ""}
	if st, err := tailscaleStatus(); err == nil {
		tsInfo["state"] = st.BackendState
		tsInfo["authURL"] = st.AuthURL
		if st.Self != nil {
			tsInfo["ip"] = ipv4(st.Self.TailscaleIPs)
			tsInfo["dns"] = strings.TrimSuffix(st.Self.DNSName, ".")
		}
	} else if tsInfo["installed"] == true {
		tsInfo["state"] = "Error"
		tsInfo["error"] = err.Error()
	}
	if out, err := ts(5*time.Second, "debug", "prefs"); err == nil {
		var p struct{ ShieldsUp bool }
		if json.Unmarshal([]byte(out), &p) == nil {
			tsInfo["shieldsUp"] = p.ShieldsUp
		}
	}
	res["tailscale"] = tsInfo

	rdInfo := map[string]any{"installed": rustdeskCmd() != nil}
	if rdInfo["installed"] == true {
		if id, err := rd(8*time.Second, "--get-id"); err == nil {
			rdInfo["id"] = strings.TrimSpace(id)
		}
	}
	res["rustdesk"] = rdInfo
	cfgMu.Lock()
	res["password"] = cfg.Password
	res["lang"] = cfg.Lang
	cfgMu.Unlock()
	writeJSON(w, res)
}

type oldIP struct {
	IP       string `json:"ip"`
	LastSeen string `json:"lastSeen,omitempty"`
	At       string `json:"at,omitempty"` // เวลาที่รวม
}

func apiPeers(w http.ResponseWriter, r *http.Request) {
	st, err := tailscaleStatus()
	if err != nil {
		fail(w, err.Error())
		return
	}
	type peer struct {
		Name     string  `json:"name"`
		DNS      string  `json:"dns"`
		OS       string  `json:"os"`
		IP       string  `json:"ip"`
		Online   bool    `json:"online"`
		LastSeen string  `json:"lastSeen,omitempty"`
		Direct   bool    `json:"direct"`
		Relay    string  `json:"relay,omitempty"`
		Old      []oldIP `json:"old,omitempty"`     // IP เก่าที่รวมเข้าเครื่องนี้
		Created  string  `json:"created,omitempty"` // เข้าวงเมื่อ (ไว้ไฮไลต์เครื่องใหม่)
	}
	list := []peer{}
	var mp []mPeer
	for _, p := range st.Peer {
		ls := p.LastSeen
		if strings.HasPrefix(ls, "0001-") {
			ls = ""
		}
		cr := p.Created
		if strings.HasPrefix(cr, "0001-") {
			cr = ""
		}
		list = append(list, peer{p.HostName, strings.TrimSuffix(p.DNSName, "."), p.OS, ipv4(p.TailscaleIPs), p.Online, ls, p.CurAddr != "", p.Relay, nil, cr})
		mp = append(mp, mPeer{p.HostName, ipv4(p.TailscaleIPs), ls, p.Online})
	}
	merged := autoMerge(mp)
	byIP := map[string]int{}
	for i, p := range list {
		byIP[p.IP] = i
	}
	cfgMu.Lock()
	for old, to := range merged {
		if i, ok := byIP[to]; ok {
			o := oldIP{IP: old, At: cfg.Merged[old].At}
			if j, ok := byIP[old]; ok {
				o.LastSeen = list[j].LastSeen
			}
			list[i].Old = append(list[i].Old, o)
		}
	}
	cfgMu.Unlock()
	out := list[:0]
	for _, p := range list {
		if _, gone := merged[p.IP]; gone {
			if _, ok := byIP[merged[p.IP]]; ok {
				continue // ซ่อนแถว IP เก่า
			}
		}
		out = append(out, p)
	}
	writeJSON(w, out)
}

var urlRe = regexp.MustCompile(`https://login\.tailscale\.com/\S+`)

func apiVPN(w http.ResponseWriter, r *http.Request) {
	var b struct{ On bool }
	if readBody(r, &b) != nil {
		fail(w, "bad request")
		return
	}
	if !b.On {
		if out, err := ts(15*time.Second, "down"); err != nil {
			fail(w, "ปิด VPN ไม่สำเร็จ: "+out)
			return
		}
		writeJSON(w, map[string]any{"ok": true})
		return
	}
	// tailscale up อาจรอให้ล็อกอิน จึงรันแบบไม่รอ แล้วดักลิงก์ล็อกอินจากข้อความ
	bin := tailscaleBin()
	if bin == "" {
		fail(w, "ยังไม่ได้ติดตั้ง Tailscale")
		return
	}
	c := exec.Command(bin, "up")
	hide(c)
	var mu sync.Mutex
	var out bytes.Buffer
	pr, pw := io.Pipe()
	c.Stdout, c.Stderr = pw, pw
	if err := c.Start(); err != nil {
		fail(w, err.Error())
		return
	}
	done := make(chan error, 1)
	go func() { done <- c.Wait(); pw.Close() }()
	go func() {
		buf := make([]byte, 1024)
		for {
			n, err := pr.Read(buf)
			mu.Lock()
			out.Write(buf[:n])
			mu.Unlock()
			if err != nil {
				return
			}
		}
	}()
	deadline := time.After(12 * time.Second)
	for {
		select {
		case err := <-done:
			mu.Lock()
			o := out.String()
			mu.Unlock()
			if err != nil {
				fail(w, "เปิด VPN ไม่สำเร็จ: "+strings.TrimSpace(o))
				return
			}
			writeJSON(w, map[string]any{"ok": true})
			return
		case <-deadline:
			writeJSON(w, map[string]any{"ok": true, "pending": true})
			return
		case <-time.After(300 * time.Millisecond):
			mu.Lock()
			u := urlRe.FindString(out.String())
			mu.Unlock()
			if u != "" {
				openURL(u)
				writeJSON(w, map[string]any{"ok": true, "loginURL": u})
				return
			}
		}
	}
}

var targetRe = regexp.MustCompile(`^[A-Za-z0-9.\-:_ ]{1,80}$`)

func apiConnect(w http.ResponseWriter, r *http.Request) {
	var b struct{ Target, Mode string }
	if readBody(r, &b) != nil || !targetRe.MatchString(b.Target) {
		fail(w, "ใส่ IP, ชื่อเครื่อง หรือ ID ให้ถูกต้อง")
		return
	}
	c := rustdeskCmd()
	if c == nil {
		fail(w, "ยังไม่ได้ติดตั้ง RustDesk")
		return
	}
	target := strings.ReplaceAll(strings.TrimSpace(b.Target), " ", "")
	flag := "--connect"
	if b.Mode == "file" { // เปิดหน้าต่างโอนไฟล์ของ RustDesk ตรงๆ
		flag = "--file-transfer"
	}
	if err := startDetached(c[0], append(c[1:], flag, target)...); err != nil {
		fail(w, err.Error())
		return
	}
	writeJSON(w, map[string]any{"ok": true, "hid": recordConnect(target)})
}

func genPassword() string {
	const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 10)
	for i := range b {
		n, _ := rand.Int(rand.Reader, big.NewInt(int64(len(chars))))
		b[i] = chars[n.Int64()]
	}
	return string(b)
}

func apiPassword(w http.ResponseWriter, r *http.Request) {
	var b struct{ Password string }
	readBody(r, &b)
	pw := strings.TrimSpace(b.Password)
	if pw == "" {
		pw = genPassword()
	}
	if len(pw) < 8 {
		fail(w, "รหัสผ่านต้องยาวอย่างน้อย 8 ตัว")
		return
	}
	out, err := rd(20*time.Second, "--password", pw)
	if err != nil || strings.Contains(strings.ToLower(out), "admin") || strings.Contains(strings.ToLower(out), "root") {
		fail(w, "ตั้งรหัสใน RustDesk ไม่สำเร็จ — ต้องเปิด RemoteDesk แบบผู้ดูแล (Windows: คลิกขวา Run as administrator / Mac-Linux: sudo) "+out)
		return
	}
	cfgMu.Lock()
	cfg.Password = pw
	saveCfg()
	cfgMu.Unlock()
	writeJSON(w, map[string]any{"ok": true, "password": pw})
}

func apiShields(w http.ResponseWriter, r *http.Request) {
	var b struct{ On bool }
	if readBody(r, &b) != nil {
		fail(w, "bad request")
		return
	}
	if out, err := ts(15*time.Second, "set", fmt.Sprintf("--shields-up=%v", b.On)); err != nil {
		fail(w, "ตั้งค่าไม่สำเร็จ: "+out)
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

var peerRe = regexp.MustCompile(`^[A-Za-z0-9.\-_]{1,100}$`)

func apiSendFile(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 4<<30)
	mr, err := r.MultipartReader()
	if err != nil {
		fail(w, "bad request")
		return
	}
	dir, _ := os.MkdirTemp("", "remotedesk-send-")
	defer os.RemoveAll(dir)
	var peer string
	var files []string
	for {
		part, err := mr.NextPart()
		if err == io.EOF {
			break
		}
		if err != nil {
			fail(w, "รับไฟล์ไม่ครบ")
			return
		}
		if part.FormName() == "peer" {
			v, _ := io.ReadAll(io.LimitReader(part, 200))
			peer = strings.TrimSpace(string(v))
			continue
		}
		if part.FormName() == "file" && part.FileName() != "" {
			name := filepath.Base(part.FileName())
			p := filepath.Join(dir, name)
			f, err := os.Create(p)
			if err != nil {
				fail(w, err.Error())
				return
			}
			io.Copy(f, part)
			f.Close()
			files = append(files, p)
		}
	}
	if !peerRe.MatchString(peer) || len(files) == 0 {
		fail(w, "เลือกเครื่องปลายทางและไฟล์ก่อน")
		return
	}
	args := append([]string{"file", "cp"}, files...)
	args = append(args, peer+":")
	if out, err := ts(30*time.Minute, args...); err != nil {
		fail(w, "ส่งไฟล์ไม่สำเร็จ: "+out)
		return
	}
	writeJSON(w, map[string]any{"ok": true, "count": len(files)})
}

func recvDir() string {
	h, _ := os.UserHomeDir()
	return filepath.Join(h, "Downloads", "RemoteDesk")
}

func apiReceive(w http.ResponseWriter, r *http.Request) {
	got, err := invPull() // แยกไฟล์ข้อมูลระบบของเครื่องลูกออก ไฟล์อื่นไปโฟลเดอร์รับไฟล์
	if err != nil {
		fail(w, "รับไฟล์ไม่สำเร็จ: "+err.Error())
		return
	}
	if got == nil {
		got = []string{}
	}
	writeJSON(w, map[string]any{"ok": true, "files": got, "dir": recvDir()})
}

func apiOpen(w http.ResponseWriter, r *http.Request) {
	var b struct{ What string }
	readBody(r, &b)
	switch b.What {
	case "rustdesk":
		c := rustdeskCmd()
		if c == nil {
			fail(w, "ยังไม่ได้ติดตั้ง RustDesk")
			return
		}
		startDetached(c[0], c[1:]...)
	case "downloads":
		d := recvDir()
		os.MkdirAll(d, 0o755)
		openURL(d)
	case "omada":
		openURL("https://omada.tplinkcloud.com/")
	case "funnel": // หน้าอนุมัติ Funnel ล่าสุดที่ Tailscale ให้มา (ตรวจรูปแบบแล้ว)
		pairMu.Lock()
		u := pairApprove
		pairMu.Unlock()
		if pairEnableRe.MatchString(u) {
			openURL(u)
		}
	case "ruijie":
		if u := rjCfg().URL; rjURLRe.MatchString(u) {
			openURL(u + "/")
		} else {
			openURL("https://cloud-as.ruijienetworks.com/")
		}
	case "ts-admin":
		openURL("https://login.tailscale.com/admin/machines")
	case "ts-keys":
		openURL("https://login.tailscale.com/admin/settings/keys")
	case "ai-keys":
		openURL("https://console.anthropic.com/settings/keys")
	case "line-dev":
		openURL("https://developers.line.biz/console/")
	case "ts-download":
		openURL("https://tailscale.com/download")
	case "rd-download":
		openURL("https://rustdesk.com/download")
	default:
		fail(w, "unknown")
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

func apiLang(w http.ResponseWriter, r *http.Request) {
	var b struct{ Lang string }
	readBody(r, &b)
	if b.Lang != "th" && b.Lang != "en" {
		fail(w, "bad lang")
		return
	}
	cfgMu.Lock()
	cfg.Lang = b.Lang
	saveCfg()
	cfgMu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

// apiLabels: GET = ชื่อ/กลุ่มที่ตั้งเอง, POST {ip,name,group} = บันทึก (ว่างทั้งคู่ = ลบ)
func apiLabels(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if r.Method == http.MethodPost {
		var b struct{ IP, Name, GroupID, Note string }
		if readBody(r, &b) != nil || !peerRe.MatchString(b.IP) {
			fail(w, "bad request")
			return
		}
		clip := func(v string) string {
			v = strings.TrimSpace(v)
			if rs := []rune(v); len(rs) > 40 {
				v = string(rs[:40])
			}
			return v
		}
		if cfg.Labels == nil {
			cfg.Labels = map[string]label{}
		}
		note := strings.TrimSpace(b.Note)
		if rs := []rune(note); len(rs) > 1000 {
			note = string(rs[:1000])
		}
		gid := strings.TrimSpace(b.GroupID)
		if gid != "" && findGroup(gid) < 0 {
			gid = ""
		}
		l := label{Name: clip(b.Name), GroupID: gid, Note: note}
		if l.Name == "" && l.GroupID == "" && l.Note == "" {
			delete(cfg.Labels, b.IP)
		} else {
			cfg.Labels[b.IP] = l
		}
		saveCfg()
	}
	m := cfg.Labels
	if m == nil {
		m = map[string]label{}
	}
	writeJSON(w, m)
}

func apiPing(w http.ResponseWriter, r *http.Request) {
	pingMu.Lock()
	lastPing = time.Now()
	pingMu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func apiQuit(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, map[string]any{"ok": true})
	go func() { time.Sleep(300 * time.Millisecond); os.Exit(0) }()
}

// ---------- เปิดหน้าต่าง ----------

func openURL(u string) {
	switch runtime.GOOS {
	case "windows":
		startDetached("rundll32", "url.dll,FileProtocolHandler", u)
	case "darwin":
		startDetached("open", u)
	default:
		startDetached("xdg-open", u)
	}
}

// openApp เปิดแบบหน้าต่างแอป (ไม่มีแถบที่อยู่) ถ้ามี Edge/Chrome ไม่มีก็เปิดเบราว์เซอร์ปกติ
func openApp(u string) { openAppSize(u, "1180,780") }

func openAppSize(u, size string) {
	appIconWatch()
	arg := "--app=" + u
	switch runtime.GOOS {
	case "windows":
		for _, p := range []string{
			os.Getenv("ProgramFiles(x86)") + `\Microsoft\Edge\Application\msedge.exe`,
			os.Getenv("ProgramFiles") + `\Microsoft\Edge\Application\msedge.exe`,
			os.Getenv("ProgramFiles") + `\Google\Chrome\Application\chrome.exe`,
			os.Getenv("ProgramFiles(x86)") + `\Google\Chrome\Application\chrome.exe`,
		} {
			if _, err := os.Stat(p); err == nil && startDetached(p, arg, "--window-size="+size) == nil {
				return
			}
		}
	case "darwin":
		for _, app := range []string{"Google Chrome", "Microsoft Edge", "Brave Browser"} {
			if _, err := os.Stat("/Applications/" + app + ".app"); err == nil {
				if startDetached("open", "-na", app, "--args", arg, "--window-size=1180,780") == nil {
					return
				}
			}
		}
	default:
		for _, b := range []string{"google-chrome", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"} {
			if p, err := exec.LookPath(b); err == nil && startDetached(p, arg, "--window-size="+size) == nil {
				return
			}
		}
	}
	openURL(u)
}

func main() {
	if len(os.Args) > 1 {
		switch os.Args[1] {
		case "--outbox": // งานเบื้องหลังบนเครื่องลูกค้า (SYSTEM)
			agentMain()
			return
		case "--agent": // ตัวรับคำสั่งประจำการบนเครื่องลูก (SYSTEM)
			agentServe()
			return
		}
	}
	if sc := readOverlay(); sc != nil {
		setupMain(sc)
		return
	}
	loadCfg()
	if cfg.Token == "" {
		cfg.Token = randHex(16)
		saveCfg()
	}
	token = cfg.Token
	p := port
	if v, err := strconv.Atoi(os.Getenv("REMOTEDESK_PORT")); err == nil && v > 1024 { // ใช้ตอนทดสอบ
		p = v
	}
	addr := fmt.Sprintf("127.0.0.1:%d", p)
	appURL := fmt.Sprintf("http://%s/#t=%s", addr, token)

	cleanupOldExe()
	ln, err := net.Listen("tcp", addr)
	if err != nil && len(os.Args) > 1 && os.Args[1] == "--after-update" {
		for i := 0; i < 40 && err != nil; i++ { // รอตัวเก่าปิด
			time.Sleep(250 * time.Millisecond)
			ln, err = net.Listen("tcp", addr)
		}
	}
	if err == nil && len(os.Args) > 1 && os.Args[1] == "--after-update" {
		closeAppWindows() // ปิดหน้าต่างของเวอร์ชันเก่า (ที่ขึ้น "อัปเดตแล้ว") ก่อนเปิดหน้าต่างใหม่
		time.Sleep(500 * time.Millisecond)
	}
	if err != nil {
		// เปิดอยู่แล้ว: แค่เปิดหน้าต่างใหม่
		openApp(appURL)
		return
	}

	sub, _ := fs.Sub(webFS, "web")
	mux := http.NewServeMux()
	mux.Handle("/", http.FileServer(http.FS(sub)))
	api := map[string]http.HandlerFunc{
		"/api/status":     apiStatus,
		"/api/peers":      apiPeers,
		"/api/vpn":        apiVPN,
		"/api/connect":    apiConnect,
		"/api/password":   apiPassword,
		"/api/shields":    apiShields,
		"/api/sendfile":   apiSendFile,
		"/api/receive":    apiReceive,
		"/api/open":       apiOpen,
		"/api/lang":       apiLang,
		"/api/ping":       apiPing,
		"/api/labels":     apiLabels,
		"/api/groups":     apiGroups,
		"/api/assign":     apiAssign,
		"/api/pingpeer":   apiPingPeer,
		"/api/settings":   apiSettings,
		"/api/watch":      apiWatch,
		"/api/linetest":   apiLineTest,
		"/api/notify":     apiNotify,
		"/api/notifytest": apiNotifyTest,
		"/api/notifychat": apiNotifyChat,
		"/api/installer":  apiInstaller,
		"/api/setuponce":  apiSetupOnce,
		"/api/installers": apiInstallers,
		"/api/opendir":    apiOpenDir,
		"/api/quit":       apiQuit,
		"/api/history":    apiHistory,
		"/api/backup":     apiBackup,
		"/api/inventory":  apiInventory,
		"/api/pushsetup":  apiPushSetup,
		"/api/mobile":     apiMobile,
		"/api/update":     apiUpdate,
		"/api/repairs":    apiRepairs,
		"/api/scripts":    apiScripts,
		"/api/auth":       apiAuth,
		"/api/merge":      apiMerge,
		"/api/omada":      apiOmada,
		"/api/ruijie":     apiRuijie,
		"/api/omadahist":  apiOmadaHist,
		"/api/nettrend":   apiNetTrend,
		"/api/syncstat":   apiSyncStat,
		"/api/pair":       apiPair,
	}
	needSession = true
	for p, h := range api {
		mux.HandleFunc(p, guard(h))
	}

	go watcher()
	go ntLoop()
	go tgPollLoop()
	go mobileLoop()
	go pairLoop()
	go syncLoop()
	go autoUpdateLoop()
	go omLoop()
	go rjLoop()

	// ปิดตัวเองเมื่อหน้าต่างแอปถูกปิด (ไม่มี ping 60 วิ) — ยกเว้นเปิดแจ้งเตือน LINE ไว้
	go func() {
		for range time.Tick(10 * time.Second) {
			pingMu.Lock()
			idle := time.Since(lastPing)
			pingMu.Unlock()
			if idle > 60*time.Second && !background() {
				os.Exit(0)
			}
		}
	}()

	bg := len(os.Args) > 1 && os.Args[1] == "--background" // เปิดเองตอนล็อกอิน: ไม่เปิดหน้าต่าง
	if bg && !mobileOn() && !background() {
		return
	}
	appIconWatch() // ไอคอนหน้าต่างแอปบน taskbar ให้คม (เฉพาะ Windows)
	if bg {
		log.Fatal(http.Serve(ln, mux))
	}
	if os.Getenv("REMOTEDESK_NO_OPEN") == "" {
		go func() { time.Sleep(300 * time.Millisecond); openApp(appURL) }()
	} else {
		log.Println("RemoteDesk:", appURL)
		pingMu.Lock()
		lastPing = time.Now().Add(24 * time.Hour)
		pingMu.Unlock()
	}
	log.Fatal(http.Serve(ln, mux))
}
