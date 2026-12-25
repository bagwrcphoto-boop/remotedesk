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
	Callback struct {
		ID      string `json:"id"`
		Data    string `json:"data"`
		Message struct {
			ID   int64 `json:"message_id"`
			Chat struct {
				ID int64 `json:"id"`
			} `json:"chat"`
		} `json:"message"`
	} `json:"callback_query"`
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
	time.Sleep(40 * time.Second) // รอรู้ก่อนว่ามีเครื่องผู้ดูแลอื่นรับคำสั่งอยู่ไหม
	for {
		if !isLeader() {
			time.Sleep(10 * time.Second)
			continue
		}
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
			if cb := u.Callback; cb.ID != "" {
				if fmt.Sprint(cb.Message.Chat.ID) == chat {
					go tgButton(cb.ID, cb.Data, cb.Message.ID)
				}
				continue
			}
			txt := strings.TrimSpace(u.Message.Text)
			if txt == "" || !strings.HasPrefix(txt, "/") {
				continue
			}
			// ตอบเฉพาะแชตที่ตั้งไว้ คนอื่นทักมาไม่ตอบ
			if fmt.Sprint(u.Message.Chat.ID) != chat {
				continue
			}
			go func() { tgSend(tgCommand(txt)) }()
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

// ---------- ปุ่มใต้ข้อความ ----------

type tgBtn struct{ Text, Data string }
type tgKb [][]tgBtn

func (k tgKb) markup() map[string]any {
	rows := [][]map[string]string{}
	for _, r := range k {
		row := []map[string]string{}
		for _, b := range r {
			row = append(row, map[string]string{"text": b.Text, "callback_data": b.Data})
		}
		rows = append(rows, row)
	}
	return map[string]any{"inline_keyboard": rows}
}

var kbAlert = tgKb{{{"ดูรายละเอียด", "d:new"}}, {{"ปิดเสียง 2 ชม.", "m:alert"}, {"รับทราบ", "ack"}}}

func kbStatus() tgKb {
	m := tgBtn{"ปิดเสียง 2 ชม.", "m"}
	if muted() {
		m = tgBtn{"เปิดเสียง", "u"}
	}
	return tgKb{{{"ดูรายละเอียด", "d"}}, {{"รีเฟรช", "s"}, m}}
}

var kbDetail = tgKb{{{"กลับ", "s"}, {"รีเฟรช", "d"}}}

// tgButton ตอบการกดปุ่ม: แก้ข้อความเดิมแทนการส่งใหม่ ยกเว้นปุ่มบนข้อความเตือนที่ต้องเก็บไว้
func tgButton(id, data string, msg int64) {
	toast := ""
	edit := func(text string, kb tgKb) {
		tgCall("editMessageText", map[string]any{"message_id": msg, "text": text, "parse_mode": "HTML",
			"disable_web_page_preview": true, "reply_markup": kb.markup()})
	}
	keys := func(kb tgKb) {
		tgCall("editMessageReplyMarkup", map[string]any{"message_id": msg, "reply_markup": kb.markup()})
	}
	mute := func() {
		until := time.Now().Add(2 * time.Hour)
		setMute(until)
		toast = "ปิดเสียงถึง " + until.Format("15:04") + " น."
	}
	switch data {
	case "t:ack", "t:mute", "t:unmute":
		toast = thButton(msg, data)
	case "s":
		edit(tgStatus(), kbStatus())
		toast = "อัปเดตแล้ว"
	case "s:new":
		tgSend(tgStatus(), kbStatus())
	case "d":
		edit(tgDetail(), kbDetail)
	case "d:new":
		tgSend(tgDetail(), kbDetail)
	case "m":
		mute()
		edit(tgStatus(), kbStatus())
	case "m:alert":
		mute()
		keys(tgKb{{{"ดูรายละเอียด", "d:new"}}, {{"เปิดเสียง", "u:alert"}, {"รับทราบ", "ack"}}})
	case "u":
		setMute(time.Time{})
		toast = "เปิดเสียงแล้ว"
		edit(tgStatus(), kbStatus())
	case "u:alert":
		setMute(time.Time{})
		toast = "เปิดเสียงแล้ว"
		keys(kbAlert)
	case "ack":
		toast = "รับทราบแล้ว"
		keys(tgKb{{{"✓ รับทราบแล้ว " + time.Now().Format("15:04") + " น.", "noop"}}, {{"ดูรายละเอียด", "d:new"}}})
	}
	tgCall("answerCallbackQuery", map[string]any{"callback_query_id": id, "text": toast})
}

// tgCommand ตอบคำสั่งที่พิมพ์มาจาก Telegram
func tgCommand(txt string) (string, tgKb) {
	f := strings.Fields(strings.TrimPrefix(txt, "/"))
	if len(f) == 0 {
		return tgHelp(), kbStatus()
	}
	switch strings.ToLower(strings.SplitN(f[0], "@", 2)[0]) {
	case "status", "start":
		return tgStatus(), kbStatus()
	case "net":
		return tgDetail(), kbDetail
	case "mute":
		d := 2 * time.Hour
		if len(f) > 1 {
			var ok bool
			if d, ok = parseSpan(f[1]); !ok {
				return "บอกช่วงเวลาแบบ <code>/mute 2h</code> หรือ <code>/mute 30m</code>", nil
			}
		}
		setMute(time.Now().Add(d))
		return "🔕 <b>ปิดเสียงแล้ว</b>\nถึง " + sinceText(time.Now().Add(d).UnixMilli()), kbStatus()
	case "unmute":
		setMute(time.Time{})
		return "🔔 <b>เปิดเสียงแล้ว</b>", kbStatus()
	}
	return tgHelp(), kbStatus()
}

func tgHelp() string {
	return "<b>กดปุ่มข้างล่างได้เลย</b>\nหรือพิมพ์ /status ดูสถานะ · /net ดูรายละเอียด · /mute 2h ปิดเสียง · /unmute เปิดเสียง"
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

type botView struct {
	Issues, Old []netIssue // เรื่องที่ต้องดู / หลุดค้างมานาน
	APIErr      []string
	Sites, Devs int
	PCOn, PCAll int
	Late        []string // คอมที่ค้างอัปเดต
}

func botLook() botView {
	v := botView{}
	add := func(site string, devs []omadaDev) {
		v.Sites++
		v.Devs += len(devs)
		for _, is := range netIssues(site, devs) {
			if is.old() {
				v.Old = append(v.Old, is)
			} else {
				v.Issues = append(v.Issues, is)
			}
		}
	}
	om, rj := omSnapshot(), rjSnapshot()
	for _, s := range om.Sites {
		add(s.Name, s.Devices)
	}
	for _, s := range rj.Sites {
		add(s.Name, rjDevs(s))
	}
	if om.Err != "" {
		v.APIErr = append(v.APIErr, "Omada")
	}
	if rj.Err != "" {
		v.APIErr = append(v.APIErr, "Ruijie")
	}
	sort.SliceStable(v.Issues, func(a, b int) bool { return len(v.Issues[a].Devs) > len(v.Issues[b].Devs) })
	if st, err := tailscaleStatus(); err == nil {
		for _, p := range st.Peer {
			v.PCAll++
			if p.Online {
				v.PCOn++
			}
		}
	}
	invMu.Lock()
	inv := invLoad()
	invMu.Unlock()
	for _, r := range inv {
		if d, ok := daysSince(str(r, "lastPatch")); ok && d >= ntNum("patchDays") {
			v.Late = append(v.Late, fmt.Sprintf("%s · %d วัน", str(r, "host"), d))
		}
	}
	sort.Strings(v.Late)
	return v
}

func tgStatus() string { return statusText(botLook()) }
func tgDetail() string { return detailText(botLook()) }

// statusText บรรทัดแรกต้องตอบได้เลยว่ามีเรื่องหรือไม่มี
func statusText(v botView) string {
	return statusBody(v) + "\nเช็คเมื่อ " + time.Now().Format("15:04") + " น."
}

func statusBody(v botView) string {
	n := len(v.Issues) + len(v.APIErr)
	s := ""
	switch {
	case n > 0:
		s = fmt.Sprintf("🔴 <b>มีเรื่องต้องดู %d จุด</b>", n)
		for _, a := range v.APIErr {
			s += "\nดึงข้อมูลจาก " + a + " ไม่ได้"
		}
		for i, is := range v.Issues {
			if i == 3 {
				s += fmt.Sprintf("\nและอีก %d จุด", len(v.Issues)-3)
				break
			}
			s += "\n" + esc(is.title())
			if is.Since > 0 {
				sep := " · "
				if n == 1 {
					sep = "\n"
				}
				s += sep + "ตั้งแต่ " + sinceText(is.Since)
			}
		}
	case v.Sites == 0:
		s = "⚪ <b>ยังไม่มีข้อมูลเครือข่าย</b>"
	case len(v.Old) > 0:
		s = "🟢 <b>ไม่มีเรื่องใหม่</b>"
	default:
		s = fmt.Sprintf("🟢 <b>ปกติทุกอย่าง</b>\nเน็ต %d ไซต์ · อุปกรณ์ครบ %d ตัว", v.Sites, v.Devs)
	}
	s += "\n"
	if len(v.Old) > 0 {
		s += fmt.Sprintf("\nหลุดค้างมานาน %d ตัว", len(v.Old))
	}
	s += fmt.Sprintf("\nคอมเปิดอยู่ %d จาก %d", v.PCOn, v.PCAll)
	if len(v.Late) > 0 {
		s += fmt.Sprintf(" · ค้างอัปเดต %d", len(v.Late))
	}
	if muted() {
		cfgMu.Lock()
		u := time.Unix(cfg.NotifyMute, 0)
		cfgMu.Unlock()
		s += "\n🔕 ปิดเสียงถึง " + sinceText(u.UnixMilli())
	}
	return s
}

func detailText(v botView) string {
	s := ""
	for i, is := range v.Issues {
		if i == 8 {
			s += fmt.Sprintf("และอีก %d จุด\n\n", len(v.Issues)-8)
			break
		}
		s += issueAlert(is)
		if len(is.Devs) > 1 {
			d := is.Devs
			more := ""
			if len(d) > 20 {
				d, more = d[:20], fmt.Sprintf(" และอีก %d", len(d)-20)
			}
			s += "\n" + esc(strings.Join(d, ", ")) + more
		}
		s += "\n\n"
	}
	for _, a := range v.APIErr {
		s += "🔴 <b>ดึงข้อมูลจาก " + a + " ไม่ได้</b>\nข้อมูลเน็ตที่เห็นอาจเก่า\n\n"
	}
	list := func(head string, l []string) {
		if len(l) == 0 {
			return
		}
		s += "<b>" + head + "</b>\n"
		for i, x := range l {
			if i == 10 {
				s += fmt.Sprintf("และอีก %d\n", len(l)-10)
				break
			}
			s += esc(x) + "\n"
		}
		s += "\n"
	}
	old := []string{}
	for _, is := range v.Old {
		old = append(old, fmt.Sprintf("%s %s · %d วัน", is.Site, is.Devs[0], int(time.Since(time.UnixMilli(is.Since)).Hours()/24)))
	}
	list("หลุดค้างมานาน", old)
	list("คอมค้างอัปเดต", v.Late)
	if s == "" {
		if v.Sites == 0 {
			s = "⚪ <b>ยังไม่มีข้อมูลเครือข่าย</b>\n\n"
		} else {
			s = "🟢 <b>ปกติทุกอย่าง</b>\nไม่มีอุปกรณ์หลุด ไม่มีคอมค้างอัปเดต\n\n"
		}
	}
	return s + "เช็คเมื่อ " + time.Now().Format("15:04") + " น."
}
