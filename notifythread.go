package main

import (
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
	"sync"
	"time"
)

// ---------- เรื่องละข้อความ: เกิดแล้วส่งครั้งเดียว จากนั้นแก้ข้อความเดิมจนจบ ----------

const (
	thFlapWindow = 30 * time.Minute // หลุดอีกภายในนี้ = เรื่องเดิม ไม่ส่งใหม่
	thReping     = 10 * time.Minute // แต่ถ้าหลุดซ้ำแล้วไม่กลับมาเกินนี้ ต้องเด้งใหม่
	thMuteFor    = 24 * time.Hour
	nightFrom    = 22
	nightTo      = 7
)

type tgThread struct {
	ID       int64  `json:"id,omitempty"` // message_id, 0 = ยังส่งไม่สำเร็จ
	Ev       string `json:"ev"`
	Title    string `json:"title"` // ตอนเกิด เช่น "อาคาร 3 ชั้น 4 เน็ตหลุดทั้งชั้น"
	Place    string `json:"place"` // ตอนกลับมา เช่น "อาคาร 3 ชั้น 4"
	Cause    string `json:"cause,omitempty"`
	Left     string `json:"left,omitempty"` // กลับมาแล้วแต่ยังเหลืออะไร
	Open     bool   `json:"open,omitempty"`
	Flaps    int    `json:"flaps,omitempty"` // จำนวนครั้งที่หลุดซ้ำ
	Since    int64  `json:"since,omitempty"` // ms ทั้งหมด
	Ack      int64  `json:"ack,omitempty"`
	Back     int64  `json:"back,omitempty"`
	Reopen   int64  `json:"reopen,omitempty"` // หลุดซ้ำเมื่อไหร่ รอดูว่าต้องเด้งใหม่ไหม
	MuteTill int64  `json:"muteTill,omitempty"`
	Dirty    bool   `json:"dirty,omitempty"` // แก้ข้อความไม่สำเร็จเพราะเน็ต รอแก้ใหม่
}

var (
	thMu    sync.Mutex // ให้ส่ง/แก้ทีละเรื่อง ปุ่มกับตัวตรวจจะได้ไม่ชนกัน
	isNight = func() bool { h := time.Now().Hour(); return h >= nightFrom || h < nightTo }
	thNow   = time.Now
	reTag   = regexp.MustCompile(`<[^>]+>`)
)

// ไซต์หรือชั้นล่มสำคัญพอที่จะส่งตอนกลางคืน (แบบไม่มีเสียง) เรื่องอื่นรอสรุปเช้า
func nightWorthy(ev string) bool { return ev == "net.site" || ev == "wan.down" }

func hhmm(ms int64) string { return strings.TrimSuffix(sinceText(ms), " น.") }

func (th *tgThread) muted() bool { return th.MuteTill > thNow().UnixMilli() }

func (th *tgThread) render() (string, tgKb) {
	line := []string{}
	add := func(s string) { line = append(line, s) }
	switch {
	case !th.Open:
		add("🟢 <b>" + esc(th.Place) + " กลับมาแล้ว</b>")
	case th.Ack > 0:
		add("🟡 <b>" + esc(th.Title) + "</b>")
	default:
		add("🔴 <b>" + esc(th.Title) + "</b>")
	}
	if th.Open && th.Cause != "" {
		add(esc(th.Cause))
	}
	switch {
	case th.Flaps > 0:
		s := fmt.Sprintf("หลุดๆ ติดๆ %d ครั้ง", th.Flaps+1)
		if th.Since > 0 {
			s += " ตั้งแต่ " + sinceText(th.Since)
		}
		add(s)
		if th.Ack > 0 {
			add(hhmm(th.Ack) + " กำลังไปดู")
		}
		if !th.Open {
			add("ล่าสุดกลับมา " + sinceText(th.Back))
		}
	case th.Open && th.Ack == 0:
		if th.Since > 0 {
			add("ตั้งแต่ " + sinceText(th.Since))
		}
	default:
		if th.Since > 0 {
			add(hhmm(th.Since) + " หลุด")
		}
		if th.Ack > 0 {
			add(hhmm(th.Ack) + " กำลังไปดู")
		}
		if !th.Open {
			s := hhmm(th.Back) + " กลับมา"
			if th.Since > 0 {
				s += " · รวม " + humanDur(time.Duration(th.Back-th.Since)*time.Millisecond)
			}
			add(s)
		}
	}
	if !th.Open && th.Left != "" {
		add("ยังหลุดอยู่: " + esc(th.Left))
	}
	mute := tgBtn{"ปิดเสียงเรื่องนี้", "t:mute"}
	if th.muted() {
		add("🔕 ปิดเสียงเรื่องนี้ถึง " + sinceText(th.MuteTill))
		mute = tgBtn{"เปิดเสียงเรื่องนี้", "t:unmute"}
	}
	kb := tgKb{}
	switch {
	case th.Open && th.Ack == 0:
		kb = tgKb{{{"กำลังไปดู", "t:ack"}, mute}}
	case th.Open:
		kb = tgKb{{{"ดูรายละเอียด", "d:new"}, mute}}
	case th.Flaps > 0 || th.muted():
		kb = tgKb{{mute}}
	}
	return strings.Join(line, "\n"), kb
}

// ---------- เก็บ/อ่านสถานะ (ถือ thMu อยู่แล้ว) ----------

func thGet(k string) *tgThread {
	ntMu.Lock()
	defer ntMu.Unlock()
	if t, ok := ntSt.Msg[k]; ok {
		return &t
	}
	return nil
}

func thPut(k string, th *tgThread) {
	ntMu.Lock()
	defer ntMu.Unlock()
	if ntSt.Msg == nil {
		ntSt.Msg = map[string]tgThread{}
	}
	if th == nil {
		delete(ntSt.Msg, k)
	} else {
		ntSt.Msg[k] = *th
	}
	ntSave()
}

func thAll() map[string]tgThread {
	ntMu.Lock()
	defer ntMu.Unlock()
	out := map[string]tgThread{}
	for k, v := range ntSt.Msg {
		out[k] = v
	}
	return out
}

// ---------- ส่ง / แก้ / ลบ ----------

func (th *tgThread) send(silent bool) {
	text, kb := th.render()
	th.ID, _ = tgSendMsg(text, kb, silent) // ไม่สำเร็จ = 0 รอบหน้าลองใหม่
	th.Dirty = false
}

func (th *tgThread) edit() {
	if th.ID == 0 {
		if !th.Open {
			th.send(true)
		}
		return // ที่ยังเปิดอยู่ thTick จะส่งให้
	}
	text, kb := th.render()
	_, err := tgCallRaw("editMessageText", map[string]any{"message_id": th.ID, "text": text, "parse_mode": "HTML",
		"disable_web_page_preview": true, "reply_markup": kb.markup()})
	th.Dirty = false
	if err == nil || strings.Contains(err.Error(), "not modified") {
		return
	}
	if strings.Contains(err.Error(), "not found") || strings.Contains(err.Error(), "can't be edited") {
		th.send(true) // ผู้ใช้ลบข้อความเดิมไปแล้ว
		return
	}
	th.Dirty = true
}

func tgDelete(id int64) {
	if id != 0 {
		tgCall("deleteMessage", map[string]any{"message_id": id})
	}
}

// thOpen เกิดเรื่อง k ต้องเรียกเฉพาะตอนเปลี่ยนสถานะ
func thOpen(k, ev string, n tgThread) {
	if !notifyOn(ev) || muted() || !isLeader() {
		return
	}
	thMu.Lock()
	defer thMu.Unlock()
	now := thNow().UnixMilli()
	n.Ev, n.Open = ev, true
	old := thGet(k)
	if old != nil && !old.Open && (old.muted() || now-old.Back < thFlapWindow.Milliseconds()) {
		old.Open, old.Ack, old.Left, old.Title, old.Cause, old.Ev = true, 0, "", n.Title, n.Cause, ev
		old.Flaps++
		if old.Reopen = now; old.muted() {
			old.Reopen = 0
		}
		old.edit()
		thPut(k, old)
		return
	}
	if isNight() && !nightWorthy(ev) {
		ntNight("🔴 " + esc(n.Title))
		return
	}
	if old != nil && old.Open { // เรื่องเดิมหนักขึ้น: เด้งใหม่ แล้วลบอันเก่า
		if old.Since > 0 && (n.Since == 0 || old.Since < n.Since) {
			n.Since = old.Since
		}
		n.MuteTill = old.MuteTill
		tgDelete(old.ID)
	}
	n.send(isNight() || n.muted())
	thPut(k, &n)
	text, _ := n.render()
	go linePush(text)
}

// thClose เรื่อง k จบแล้ว แก้ข้อความเดิม ไม่เด้ง
func thClose(k, ev, place string, since int64, left string) {
	if !isLeader() {
		return
	}
	thMu.Lock()
	defer thMu.Unlock()
	now := thNow().UnixMilli()
	th := thGet(k)
	if th == nil { // ไม่มีข้อความเดิมให้แก้ (เตือนจากเครื่องอื่นหรือรุ่นก่อน หรือเกิดตอนกลางคืน)
		if !notifyOn(ev) || muted() {
			return
		}
		th = &tgThread{Ev: ev, Place: place, Since: since, Back: now, Left: left}
		text, kb := th.render()
		if isNight() && !nightWorthy(ev) {
			ntNight("🟢 " + esc(place) + " กลับมาแล้ว")
			return
		}
		tgSendMsg(text, kb, true)
		go linePush(text)
		return
	}
	if !th.Open {
		return
	}
	th.Open, th.Back, th.Reopen, th.Left = false, now, 0, left
	th.edit()
	thPut(k, th)
	text, _ := th.render()
	go linePush(text)
}

// thDrop เรื่องเล็กถูกรวมเข้าเรื่องใหญ่ที่มีข้อความแล้ว ลบอันเล็กทิ้ง
func thDrop(k, into string) {
	thMu.Lock()
	defer thMu.Unlock()
	big, th := thGet(into), thGet(k)
	if th == nil || big == nil || !big.Open {
		return
	}
	tgDelete(th.ID)
	thPut(k, nil)
}

func thIsOpen(k string) bool { t := thGet(k); return t != nil && t.Open }

// thTick เดินทุกรอบตรวจ: ส่งที่ค้าง เด้งใหม่ถ้าหลุดซ้ำแล้วไม่กลับ และล้างของเก่า
func thTick() {
	if !isLeader() {
		return
	}
	thMu.Lock()
	defer thMu.Unlock()
	now := thNow().UnixMilli()
	for k, t := range thAll() {
		th := t
		switch {
		case !th.Open && now-th.Back > (7*24*time.Hour).Milliseconds() && !th.muted():
			thPut(k, nil)
		case th.Open && th.ID == 0:
			th.send(isNight() || th.muted() || muted())
			thPut(k, &th)
		case th.Dirty:
			th.edit()
			thPut(k, &th)
		case th.Open && th.Reopen > 0 && now-th.Reopen > thReping.Milliseconds() && !th.muted() && !muted() && !isNight():
			old := th.ID
			th.Reopen = 0
			if th.Ack == 0 { // กดกำลังไปดูแล้วไม่ต้องเด้งซ้ำ
				if th.send(false); th.ID != 0 {
					tgDelete(old)
				} else {
					th.ID, th.Reopen = old, t.Reopen
				}
			}
			thPut(k, &th)
		}
	}
}

// thButton ปุ่มบนข้อความของเรื่องนั้น คืนข้อความสั้นๆ ที่เด้งตอนกด
func thButton(msg int64, act string) string {
	thMu.Lock()
	defer thMu.Unlock()
	for k, t := range thAll() {
		if t.ID != msg {
			continue
		}
		th, toast, now := t, "", thNow()
		switch act {
		case "t:ack":
			if !th.Open {
				return "เรื่องนี้จบแล้ว"
			}
			th.Ack, toast = now.UnixMilli(), "รับทราบ กำลังไปดู"
		case "t:mute":
			th.MuteTill, th.Reopen, toast = now.Add(thMuteFor).UnixMilli(), 0, "ปิดเสียงเฉพาะเรื่องนี้ 24 ชม."
		case "t:unmute":
			th.MuteTill, toast = 0, "เปิดเสียงเรื่องนี้แล้ว"
		}
		th.edit()
		thPut(k, &th)
		return toast
	}
	return "ข้อความนี้เก่าแล้ว พิมพ์ /status ดูล่าสุด"
}

// ntOpen/ntClose สำหรับเรื่องที่มีจบ ใช้คู่กับสถานะเดิมของ ntFire/ntOff
func ntOpen(ev, id string, th tgThread) {
	k := ev + "|" + id
	if !notifyOn(ev) || muted() {
		return
	}
	ntMu.Lock()
	if ntSt.On[k] {
		ntMu.Unlock()
		return
	}
	ntSt.On[k] = true
	ntSave()
	ntMu.Unlock()
	thOpen(k, ev, th)
}

func ntClose(ev, id, place string) {
	if ntOff(ev, id) {
		thClose(ev+"|"+id, ev, place, 0, "")
	}
}

// ntNight เก็บไว้รวมในสรุปเช้า บรรทัดเดียวต่อเรื่อง
func ntNight(text string) {
	s := strings.Join(strings.Split(reTag.ReplaceAllString(text, ""), "\n"), " · ")
	ntMu.Lock()
	defer ntMu.Unlock()
	ntSt.Dig["night"] += thNow().Format("15:04") + " " + s + "\n"
	ntSave()
}

func msgID(raw json.RawMessage) int64 {
	var m struct {
		ID int64 `json:"message_id"`
	}
	json.Unmarshal(raw, &m)
	return m.ID
}

func tgSendMsg(text string, kb tgKb, silent bool) (int64, error) {
	m := map[string]any{"text": text, "parse_mode": "HTML", "disable_web_page_preview": true}
	if len(kb) > 0 {
		m["reply_markup"] = kb.markup()
	}
	if silent {
		m["disable_notification"] = true
	}
	raw, err := tgCallRaw("sendMessage", m)
	return msgID(raw), err
}

// tgSendLong ตัดที่ขึ้นบรรทัดใหม่ เพราะ Telegram รับไม่เกิน 4096 ตัวอักษรต่อข้อความ
func tgSendLong(text string, kb tgKb) {
	part, n := []string{}, 0
	for _, l := range strings.Split(text, "\n") {
		if w := len([]rune(l)) + 1; n+w > 3800 && n > 0 {
			tgSendMsg(strings.Join(part, "\n"), nil, false)
			part, n = nil, 0
		}
		part = append(part, l)
		n += len([]rune(l)) + 1
	}
	tgSendMsg(strings.Join(part, "\n"), kb, false)
}
