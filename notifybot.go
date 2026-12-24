package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"sort"
	"strconv"
	"strings"
	"time"
)

// ---------- บอทรับคำสั่งกลับ: ถามสถานะจากมือถือได้ ----------

type tgUpdate struct {
	UpdateID int64 `json:"update_id"`
	Message  struct {
		Text string `json:"text"`
		From struct {
			FirstName string `json:"first_name"`
		} `json:"from"`
		Chat struct {
			ID   int64  `json:"id"`
			Type string `json:"type"`
		} `json:"chat"`
	} `json:"message"`
}

// ระหว่างกดหา Chat ID ต้องหยุด long-poll ก่อน ไม่งั้น Telegram ตอบ 409 Conflict
var tgPause = make(chan struct{}, 1)

func tgHold(f func()) {
	tgPause <- struct{}{}
	defer func() { <-tgPause }()
	time.Sleep(300 * time.Millisecond) // ให้รอบที่ค้างอยู่จบก่อน
	f()
}

func tgPollLoop() {
	var offset int64
	for {
		cfgMu.Lock()
		tok, chat := cfg.Telegram.Token, cfg.Telegram.ChatID
		cfgMu.Unlock()
		if tok == "" {
			time.Sleep(30 * time.Second)
			continue
		}
		if chat == "" { // มี token แล้วแต่ยังไม่รู้จะส่งหาใคร — หาให้เอง
			if !tgAutoChat(tok) {
				time.Sleep(30 * time.Second)
			}
			continue
		}
		select {
		case tgPause <- struct{}{}:
			<-tgPause
		default:
			time.Sleep(2 * time.Second) // มีคนกำลังหา Chat ID อยู่ รอก่อน
			continue
		}
		ups, err := tgGetUpdates(tok, offset)
		if err != nil {
			time.Sleep(30 * time.Second)
			continue
		}
		for _, u := range ups {
			offset = u.UpdateID + 1
			txt := strings.TrimSpace(u.Message.Text)
			if txt == "" || !strings.HasPrefix(txt, "/") {
				continue
			}
			// ตอบเฉพาะแชตที่ตั้งไว้ คนอื่นทักมาไม่ตอบ
			if fmt.Sprint(u.Message.Chat.ID) != chat {
				continue
			}
			go tgPush(tgCommand(txt))
		}
		if len(ups) == 0 {
			time.Sleep(3 * time.Second)
		}
	}
}

// tgAutoChat ผูกกับแชตส่วนตัวที่ทักบอทมาให้เอง ไม่ต้องกดหา Chat ID
// ผูกเฉพาะตอนมีคนทักมาคนเดียว ถ้ามีหลายคนต้องให้เจ้าของเลือกเองในหน้าตั้งค่า
func tgAutoChat(tok string) bool {
	select {
	case tgPause <- struct{}{}:
		defer func() { <-tgPause }()
	default:
		return false // กำลังกดหาจากหน้าตั้งค่าอยู่
	}
	res, err := (&http.Client{Timeout: 20 * time.Second}).Get(tgAPI + "/bot" + tok + "/getUpdates?limit=100")
	if err != nil {
		return false
	}
	defer res.Body.Close()
	var out struct {
		OK     bool       `json:"ok"`
		Result []tgUpdate `json:"result"`
	}
	if json.NewDecoder(res.Body).Decode(&out) != nil || !out.OK {
		return false
	}
	var id int64
	for _, u := range out.Result {
		c := u.Message.Chat
		if c.Type != "private" || c.ID == id {
			continue
		}
		if id != 0 {
			return false
		}
		id = c.ID
	}
	if id == 0 {
		return false
	}
	cfgMu.Lock()
	if cfg.Telegram.Token != tok || cfg.Telegram.ChatID != "" { // ถูกแก้ระหว่างรอ
		cfgMu.Unlock()
		return false
	}
	cfg.Telegram.ChatID = fmt.Sprint(id)
	saveCfg()
	cfgMu.Unlock()
	host, _ := os.Hostname()
	go tgPush("✅ <b>RemoteDesk</b> ต่อแล้ว\nตั้งค่าให้อัตโนมัติจาก " + esc(host) + "\nพิมพ์ /status เพื่อดูสถานะ")
	return true
}

func tgGetUpdates(tok string, offset int64) ([]tgUpdate, error) {
	q := url.Values{"timeout": {"25"}, "limit": {"20"}}
	if offset > 0 {
		q.Set("offset", strconv.FormatInt(offset, 10))
	}
	res, err := (&http.Client{Timeout: 35 * time.Second}).Get(tgAPI + "/bot" + tok + "/getUpdates?" + q.Encode())
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	var out struct {
		OK     bool       `json:"ok"`
		Result []tgUpdate `json:"result"`
	}
	if json.NewDecoder(res.Body).Decode(&out) != nil || !out.OK {
		return nil, fmt.Errorf("getUpdates ไม่สำเร็จ")
	}
	return out.Result, nil
}

// tgCommand ตอบคำสั่งที่พิมพ์มาจาก Telegram
func tgCommand(txt string) string {
	f := strings.Fields(strings.TrimPrefix(txt, "/"))
	if len(f) == 0 {
		return tgHelp()
	}
	cmd := strings.ToLower(strings.SplitN(f[0], "@", 2)[0])
	switch cmd {
	case "status", "start":
		return tgStatus()
	case "net":
		return tgNetStatus()
	case "mute":
		if len(f) > 1 {
			if d, ok := parseSpan(f[1]); ok {
				setMute(time.Now().Add(d))
				return fmt.Sprintf("🔕 ปิดเสียงแจ้งเตือน %s (ถึง %s น.)", humanDur(d), time.Now().Add(d).Format("15:04"))
			}
			return "บอกช่วงเวลาแบบ <code>/mute 2h</code> หรือ <code>/mute 30m</code>"
		}
		setMute(time.Now().Add(2 * time.Hour))
		return "🔕 ปิดเสียงแจ้งเตือน 2 ชม."
	case "unmute":
		setMute(time.Time{})
		return "🔔 เปิดเสียงแจ้งเตือนแล้ว"
	default:
		return tgHelp()
	}
}

func tgHelp() string {
	return "<b>คำสั่งที่ใช้ได้</b>\n" +
		"/status — สรุปเครื่องและเครือข่ายตอนนี้\n" +
		"/net — อุปกรณ์เครือข่ายที่หลุดอยู่\n" +
		"/mute 2h — ปิดเสียงชั่วคราว (30m, 2h, 1d)\n" +
		"/unmute — เปิดเสียงกลับ"
}

func parseSpan(s string) (time.Duration, bool) {
	s = strings.ToLower(strings.TrimSpace(s))
	if s == "" {
		return 0, false
	}
	unit := s[len(s)-1]
	n, err := strconv.Atoi(s[:len(s)-1])
	if err != nil || n <= 0 {
		return 0, false
	}
	switch unit {
	case 'm':
		return time.Duration(n) * time.Minute, true
	case 'h':
		return time.Duration(n) * time.Hour, true
	case 'd':
		return time.Duration(n) * 24 * time.Hour, true
	}
	return 0, false
}

func setMute(until time.Time) {
	cfgMu.Lock()
	if until.IsZero() {
		cfg.NotifyMute = 0
	} else {
		cfg.NotifyMute = until.Unix()
	}
	saveCfg()
	cfgMu.Unlock()
}

func muted() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.NotifyMute > time.Now().Unix()
}

func tgStatus() string {
	invMu.Lock()
	inv := invLoad()
	invMu.Unlock()
	on, off := 0, 0
	if st, err := tailscaleStatus(); err == nil {
		for _, p := range st.Peer {
			if p.Online {
				on++
			} else {
				off++
			}
		}
	}
	care := 0
	for _, r := range inv {
		if d, ok := daysSince(str(r, "lastPatch")); ok && d >= ntNum("patchDays") {
			care++
		}
	}
	netOff := len(netDown())
	s := fmt.Sprintf("📊 <b>สถานะตอนนี้</b> · %s น.\nเครื่อง: ออนไลน์ %d · ออฟไลน์ %d · ในระบบ %d\nค้างอัปเดต: %d เครื่อง\n",
		time.Now().Format("15:04"), on, off, len(inv), care)
	if netOff == 0 {
		s += "เครือข่าย: ปกติทุกไซต์"
	} else {
		s += fmt.Sprintf("เครือข่าย: อุปกรณ์หลุด %d ตัว — พิมพ์ /net ดูรายตัว", netOff)
	}
	if muted() {
		cfgMu.Lock()
		u := time.Unix(cfg.NotifyMute, 0)
		cfgMu.Unlock()
		s += "\n🔕 ปิดเสียงอยู่ถึง " + u.Format("15:04") + " น."
	}
	return s
}

func netDown() []string {
	out := []string{}
	for _, s := range omSnapshot().Sites {
		for _, d := range s.Devices {
			if !d.Online {
				out = append(out, s.Name+" · "+d.Name)
			}
		}
	}
	for _, s := range rjSnapshot().Sites {
		for _, d := range s.Devices {
			if !d.Online {
				out = append(out, s.Name+" · "+d.Name)
			}
		}
	}
	sort.Strings(out)
	return out
}

func tgNetStatus() string {
	d := netDown()
	if len(d) == 0 {
		return "✅ <b>เครือข่ายปกติ</b>\nอุปกรณ์ออนไลน์ครบทุกตัว"
	}
	s := fmt.Sprintf("🔴 <b>อุปกรณ์หลุด %d ตัว</b>\n", len(d))
	for i, x := range d {
		if i == 20 {
			s += fmt.Sprintf("และอีก %d", len(d)-20)
			break
		}
		s += "· " + esc(x) + "\n"
	}
	return s
}
