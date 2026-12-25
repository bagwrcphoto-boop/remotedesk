package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---------- แจ้งเตือน: Telegram (และ LINE เดิมถ้ายังตั้งไว้) ----------

type tgCfg struct {
	Token  string `json:"token,omitempty"`  // bot token จาก @BotFather
	ChatID string `json:"chatId,omitempty"` // แชตปลายทาง
}

// offline: หลุดเกินกี่นาทีถึงเตือน และเตือนเฉพาะช่วงเวลาทำงาน
// ปิดเครื่องตอนเย็นหรือรีบูตจะไม่เข้าเงื่อนไข
const (
	offlineGrace = 30 * time.Minute
	offlineFrom  = 8  // 08:00
	offlineTo    = 18 // 18:00
)

func notifyOn(ev string) bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if v, ok := cfg.Notify[ev]; ok {
		return v
	}
	return evDefaultOn(ev)
}

// notify ส่งเข้าทุกช่องทางที่ตั้งค่าไว้ ไม่บล็อกผู้เรียก
func notify(ev, text string) { notifyKb(ev, text, nil) }

// เรื่องที่รู้เฉพาะเครื่องที่ทำ ส่งจากเครื่องนั้นเลย ไม่ต้องรอเครื่องหลัก
var notifyLocal = map[string]bool{"sys.script": true, "pc.new": true}

func notifyKb(ev, text string, kb tgKb) {
	if !notifyOn(ev) || muted() || (!notifyLocal[ev] && !isLeader()) {
		return
	}
	if isNight() && !notifyLocal[ev] && !strings.HasPrefix(ev, "sum.") {
		ntNight(text) // กลางคืนไม่กวน เก็บไว้ในสรุปเช้า
		return
	}
	batMu.Lock()
	defer batMu.Unlock()
	batWait[ev] = append(batWait[ev], batItem{text, kb})
	if len(batWait[ev]) == 1 {
		time.AfterFunc(batDelay, func() { batFlush(ev) })
	}
}

// เรื่องชนิดเดียวกันที่เกิดพร้อมกันหลายตัว (เช่นไฟกลับมาแล้วอุปกรณ์รีบูตทั้งตึก) รวมเป็นข้อความเดียว
type batItem struct {
	text string
	kb   tgKb
}

var (
	batMu    sync.Mutex
	batWait  = map[string][]batItem{}
	batDelay = 5 * time.Second
)

func batFlush(ev string) {
	batMu.Lock()
	l := batWait[ev]
	delete(batWait, ev)
	batMu.Unlock()
	if len(l) == 0 {
		return
	}
	text, kb := l[0].text, l[0].kb
	if len(l) > 1 {
		text, kb = batJoin(l), nil
	}
	tgSendMsg(text, kb, isNight())
	linePush(text) // เงียบไว้ถ้ายังไม่ได้ตั้ง LINE
}

func batJoin(l []batItem) string {
	head, _, _ := strings.Cut(l[0].text, "\n")
	s := head + fmt.Sprintf(" · %d รายการ", len(l))
	for i, x := range l {
		if i == 10 {
			s += fmt.Sprintf("\nและอีก %d", len(l)-10)
			break
		}
		h, body, _ := strings.Cut(x.text, "\n")
		if h != head || body == "" { // หัวไม่เหมือนกัน เก็บไว้ทั้งบรรทัด
			body = reTag.ReplaceAllString(x.text, "")
		}
		s += "\n· " + strings.ReplaceAll(body, "\n", " · ")
	}
	return s
}

var tgAPI = "https://api.telegram.org" // แยกไว้ให้เทสต์ชี้ไปที่เซิร์ฟเวอร์จำลองได้

func tgPush(text string) error { return tgSend(text, nil) }

func tgSend(text string, kb tgKb) error {
	_, err := tgSendMsg(text, kb, false)
	return err
}

func tgCall(method string, m map[string]any) error {
	_, err := tgCallRaw(method, m)
	return err
}

// tgCallRaw เรียก Telegram โดยเติมแชตที่ตั้งไว้ให้เสมอ
func tgCallRaw(method string, m map[string]any) (json.RawMessage, error) {
	cfgMu.Lock()
	tc := cfg.Telegram
	cfgMu.Unlock()
	if tc.Token == "" || tc.ChatID == "" {
		return nil, fmt.Errorf("ยังไม่ได้ใส่ bot token หรือ Chat ID")
	}
	if method != "answerCallbackQuery" {
		m["chat_id"] = tc.ChatID
	}
	body, _ := json.Marshal(m)
	res, err := (&http.Client{Timeout: 15 * time.Second}).Post(
		tgAPI+"/bot"+tc.Token+"/"+method,
		"application/json", bytes.NewReader(body))
	if err != nil {
		return nil, fmt.Errorf("ส่งไม่ออก: %v", err)
	}
	defer res.Body.Close()
	var out struct {
		OK          bool            `json:"ok"`
		Description string          `json:"description"`
		Result      json.RawMessage `json:"result"`
	}
	json.NewDecoder(res.Body).Decode(&out)
	if !out.OK {
		if out.Description == "" {
			out.Description = fmt.Sprintf("HTTP %d", res.StatusCode)
		}
		return nil, fmt.Errorf("Telegram ตอบกลับ: %s", out.Description)
	}
	return out.Result, nil
}

func esc(s string) string {
	return strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;").Replace(s)
}

// ---------- API ----------

func apiNotify(w http.ResponseWriter, r *http.Request) {
	if r.Method == "POST" {
		var b struct {
			Token  *string         `json:"token"`
			ChatID *string         `json:"chatId"`
			Events map[string]bool `json:"events"`
			Nums   map[string]int  `json:"nums"`
			Deny   *string         `json:"deny"`
		}
		if readBody(r, &b) != nil {
			fail(w, "ข้อมูลไม่ถูกต้อง")
			return
		}
		cfgMu.Lock()
		if b.Token != nil {
			if t := strings.TrimSpace(*b.Token); t != "•" && t != "" {
				cfg.Telegram.Token = t
			} else if t == "" {
				cfg.Telegram.Token = ""
			}
		}
		if b.ChatID != nil {
			cfg.Telegram.ChatID = strings.TrimSpace(*b.ChatID)
		}
		if b.Events != nil {
			if cfg.Notify == nil {
				cfg.Notify = map[string]bool{}
			}
			for k, v := range b.Events {
				if _, ok := evByKey[k]; ok {
					cfg.Notify[k] = v
				}
			}
		}
		if b.Nums != nil {
			if cfg.NotifyNum == nil {
				cfg.NotifyNum = map[string]int{}
			}
			for k, v := range b.Nums {
				if _, ok := ntNumDefault[k]; ok && v > 0 {
					cfg.NotifyNum[k] = v
				}
			}
		}
		if b.Deny != nil {
			list := []string{}
			for _, x := range strings.Split(*b.Deny, ",") {
				if x = strings.TrimSpace(x); x != "" {
					list = append(list, x)
				}
			}
			cfg.NotifyDeny = list
		}
		saveCfg()
		cfgMu.Unlock()
	}
	cfgMu.Lock()
	masked := ""
	if t := cfg.Telegram.Token; t != "" {
		masked = "•"
		if i := strings.Index(t, ":"); i > 0 {
			masked = t[:i] + ":••••"
		}
	}
	ev := []map[string]any{}
	for _, d := range evDefs {
		on := evDefaultOn(d.Key)
		if v, ok := cfg.Notify[d.Key]; ok {
			on = v
		}
		e := map[string]any{"key": d.Key, "grp": d.Grp, "title": d.Title, "lv": d.Lv, "dig": d.Dig, "on": on}
		if ns, ok := evNums[d.Key]; ok {
			e["nums"] = ns
		}
		ev = append(ev, e)
	}
	chat, line := cfg.Telegram.ChatID, cfg.Line.Token != "" && cfg.Line.To != ""
	nums := map[string]any{}
	for k, d := range ntNumDefault {
		v := d
		if x, ok := cfg.NotifyNum[k]; ok && x > 0 {
			v = x
		}
		nums[k] = map[string]any{"v": v, "label": ntNumLabel[k][0], "unit": ntNumLabel[k][1]}
	}
	deny := strings.Join(cfg.NotifyDeny, ", ")
	cfgMu.Unlock()
	writeJSON(w, map[string]any{"token": masked, "chatId": chat, "events": ev, "nums": nums, "deny": deny,
		"lineOn": line, "graceMin": int(offlineGrace / time.Minute),
		"from": offlineFrom, "to": offlineTo})
}

func apiNotifyTest(w http.ResponseWriter, r *http.Request) {
	host, _ := os.Hostname()
	if err := tgPush("✅ <b>RemoteDesk</b> ต่อแล้ว\nทดสอบจาก " + esc(host)); err != nil {
		fail(w, err.Error())
		return
	}
	writeJSON(w, map[string]any{"ok": true})
}

// apiNotifyChat อ่านข้อความล่าสุดที่ทักบอทมา เพื่อหยิบ Chat ID ให้เอง
func apiNotifyChat(w http.ResponseWriter, r *http.Request) {
	cfgMu.Lock()
	tok := cfg.Telegram.Token
	cfgMu.Unlock()
	if tok == "" {
		fail(w, "ใส่ bot token แล้วกดบันทึกก่อน")
		return
	}
	var res *http.Response
	var err error
	tgHold(func() {
		res, err = (&http.Client{Timeout: 20 * time.Second}).Get(
			tgAPI + "/bot" + tok + "/getUpdates?limit=50&offset=-50")
	})
	if err != nil {
		fail(w, "ติดต่อ Telegram ไม่ได้: "+err.Error())
		return
	}
	defer res.Body.Close()
	var out struct {
		OK          bool   `json:"ok"`
		Description string `json:"description"`
		Result      []struct {
			Message struct {
				Chat struct {
					ID        int64  `json:"id"`
					Type      string `json:"type"`
					Title     string `json:"title"`
					Username  string `json:"username"`
					FirstName string `json:"first_name"`
				} `json:"chat"`
			} `json:"message"`
		} `json:"result"`
	}
	json.NewDecoder(res.Body).Decode(&out)
	if !out.OK {
		if strings.Contains(out.Description, "Conflict") {
			fail(w, "ตัวรับคำสั่งกำลังทำงานอยู่ รออีกสักครู่แล้วกดใหม่")
			return
		}
		fail(w, "Telegram ตอบกลับ: "+out.Description)
		return
	}
	seen := map[int64]bool{}
	type chat struct {
		ID   string `json:"id"`
		Name string `json:"name"`
	}
	list := []chat{}
	for _, u := range out.Result {
		c := u.Message.Chat
		if c.ID == 0 || seen[c.ID] {
			continue
		}
		seen[c.ID] = true
		name := c.Title
		if name == "" {
			name = strings.TrimSpace(c.FirstName)
		}
		if name == "" {
			name = c.Username
		}
		kind := "กลุ่ม"
		if c.Type == "private" {
			kind = "ส่วนตัว"
		}
		list = append(list, chat{fmt.Sprint(c.ID), fmt.Sprintf("%s (%s)", name, kind)})
	}
	sort.Slice(list, func(i, j int) bool { return list[i].Name < list[j].Name })
	writeJSON(w, map[string]any{"chats": list})
}
