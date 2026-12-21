package main

// ดูจากมือถือ: เปิดหน้าดูอย่างเดียวบน IP VPN ของเครื่องนี้ (พอร์ต 47801)
// - ฟังเฉพาะ IP ของ Tailscale (วง LAN เข้าไม่ได้) และต้องมีรหัสลับในลิงก์ (เครื่องลูกค้าก็อยู่ใน VPN เดียวกัน)
// - อ่านอย่างเดียว: ไม่มีปุ่มสร้างตัวติดตั้ง ไม่แก้ค่า ไม่ส่งไฟล์
// - เปิดไว้ = โปรแกรมทำงานเบื้องหลังต่อ และเปิดเองตอนล็อกอิน Windows

import (
	"crypto/subtle"
	"encoding/json"
	"io/fs"
	"net"
	"net/http"
	"os"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
)

const mobilePort = "47801"

var (
	mobMu   sync.Mutex
	mobLn   net.Listener
	mobAddr string
)

func mobileOn() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.MobileOn && len(cfg.MobileKey) >= 32
}

func mobileURL() string {
	mobMu.Lock()
	a := mobAddr
	mobMu.Unlock()
	cfgMu.Lock()
	k := cfg.MobileKey
	cfgMu.Unlock()
	if a == "" || k == "" {
		return ""
	}
	return "http://" + a + "/#k=" + k
}

// mobileLoop เปิด/ปิดตัวฟังตามค่าตั้ง และย้ายตาม IP VPN (เช็กทุก 20 วิ)
func mobileLoop() {
	for {
		want := ""
		if mobileOn() {
			if st, err := tailscaleStatus(); err == nil && st.Self != nil && st.BackendState == "Running" {
				if ip := ipv4(st.Self.TailscaleIPs); adminIPRe.MatchString(ip) {
					want = net.JoinHostPort(ip, mobilePort)
				}
			}
		}
		mobMu.Lock()
		if mobAddr != want {
			if mobLn != nil {
				mobLn.Close()
				mobLn, mobAddr = nil, ""
			}
			if want != "" {
				if ln, err := net.Listen("tcp", want); err == nil {
					mobLn, mobAddr = ln, want
					go http.Serve(ln, mobileMux())
				}
			}
		}
		mobMu.Unlock()
		time.Sleep(20 * time.Second)
	}
}

func mobileMux() http.Handler {
	sub, _ := fs.Sub(webFS, "web")
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		b, _ := fs.ReadFile(sub, "mobile.html")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(b)
	})
	mux.Handle("/fonts/", http.FileServer(http.FS(sub)))
	mux.HandleFunc("/m/data", mobileData)
	mux.HandleFunc("/m/mk", mobileMk)
	return mux
}

// mobileData ส่งข้อมูลทั้งหมดที่หน้ามือถือต้องใช้ในครั้งเดียว (อ่านอย่างเดียว)
func mobileData(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	key, on := cfg.MobileKey, cfg.MobileOn
	labels := map[string]label{}
	for k, v := range cfg.Labels {
		labels[k] = v
	}
	groups := append([]group{}, cfg.Groups...)
	cfgMu.Unlock()
	got := r.Header.Get("X-Key")
	if !on || len(key) < 32 || subtle.ConstantTimeCompare([]byte(got), []byte(key)) != 1 {
		time.Sleep(500 * time.Millisecond) // ชะลอการเดารหัส
		http.Error(w, "forbidden", 403)
		return
	}
	type peer struct {
		Name     string `json:"name"`
		OS       string `json:"os"`
		IP       string `json:"ip"`
		Online   bool   `json:"online"`
		LastSeen string `json:"lastSeen,omitempty"`
		Direct   bool   `json:"direct"`
	}
	peers := []peer{}
	self := ""
	if st, err := tailscaleStatus(); err == nil {
		if st.Self != nil {
			self = st.Self.HostName
		}
		for _, p := range st.Peer {
			ls := p.LastSeen
			if strings.HasPrefix(ls, "0001-") {
				ls = ""
			}
			peers = append(peers, peer{p.HostName, p.OS, ipv4(p.TailscaleIPs), p.Online, ls, p.CurAddr != ""})
		}
	}
	invMu.Lock()
	inv := invLoad()
	invMu.Unlock()
	histMu.Lock()
	histLoad()
	hist := append([]histEntry{}, history...)
	histMu.Unlock()
	sort.Slice(hist, func(i, j int) bool { return hist[i].ID > hist[j].ID })
	if len(hist) > 100 {
		hist = hist[:100]
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(map[string]any{
		"self": self, "peers": peers, "labels": labels, "groups": groups, "inv": inv, "history": hist,
	})
}

// GET → สถานะ · POST {on} เปิด/ปิด · POST {rotate:true} สร้างลิงก์ใหม่ (ลิงก์เก่าใช้ไม่ได้)
func apiMobile(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost {
		var b struct {
			On     *bool
			Rotate bool
		}
		if readBody(r, &b) != nil {
			fail(w, "bad request")
			return
		}
		cfgMu.Lock()
		if b.On != nil {
			cfg.MobileOn = *b.On
		}
		if b.Rotate || (cfg.MobileOn && len(cfg.MobileKey) < 32) {
			cfg.MobileKey = randHex(24)
		}
		on := cfg.MobileOn
		saveCfg()
		cfgMu.Unlock()
		setAutostart(on)
		// ให้ตัวฟังเปิด/ปิดทันที ไม่ต้องรอรอบ 20 วิ
		go func() {
			mobMu.Lock()
			if !on && mobLn != nil {
				mobLn.Close()
				mobLn, mobAddr = nil, ""
			}
			mobMu.Unlock()
		}()
		if on {
			for i := 0; i < 30 && mobileURL() == ""; i++ {
				time.Sleep(100 * time.Millisecond)
			}
		}
	}
	on := mobileOn()
	res := map[string]any{"on": on}
	if on {
		res["url"] = mobileURL()
		if res["url"] == "" {
			res["warn"] = "เปิดแล้ว แต่ยังหา IP VPN ของเครื่องนี้ไม่เจอ — เปิด VPN ก่อน"
		}
	}
	writeJSON(w, res)
}

// setAutostart ให้ Windows เปิด RemoteDesk เองตอนล็อกอิน (แบบไม่เปิดหน้าต่าง) เพื่อให้มือถือดูได้ตลอด
func setAutostart(on bool) {
	if runtime.GOOS != "windows" {
		return
	}
	const key = `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`
	if !on {
		run(10*time.Second, "reg", "delete", key, "/v", "RemoteDesk", "/f")
		return
	}
	if exe, err := os.Executable(); err == nil {
		run(10*time.Second, "reg", "add", key, "/v", "RemoteDesk", "/t", "REG_SZ", "/d", `"`+exe+`" --background`, "/f")
	}
}
