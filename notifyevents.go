package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---------- ทะเบียนเรื่องที่เตือนได้ ----------
// lv: q = ชุดจำเป็น, r = เพิ่มในชุดละเอียด, a = เปิดเองเท่านั้น
// dig: ไม่ยิงทันที แต่เก็บไว้รวบส่ง — d วันละครั้ง, w สัปดาห์ละครั้ง, m เดือนละครั้ง

type evDef struct {
	Key, Grp, Title, Lv, Dig string
}

var evDefs = []evDef{
	// เครือข่าย · อุปกรณ์
	{"net.down", "เครือข่าย · อุปกรณ์", "อุปกรณ์เครือข่ายหลุด", "q", ""},
	{"net.site", "เครือข่าย · อุปกรณ์", "ทั้งไซต์หรือทั้งชั้นล่ม", "q", ""},
	{"net.up", "เครือข่าย · อุปกรณ์", "อุปกรณ์กลับมาออนไลน์", "r", ""},
	{"net.reboot", "เครือข่าย · อุปกรณ์", "อุปกรณ์รีบูตเอง", "r", ""},
	{"net.newdev", "เครือข่าย · อุปกรณ์", "อุปกรณ์แปลกหน้าโผล่", "r", ""},
	{"net.load", "เครือข่าย · อุปกรณ์", "CPU หรือ RAM อุปกรณ์สูง", "a", ""},
	{"net.fw", "เครือข่าย · อุปกรณ์", "มีเฟิร์มแวร์ใหม่", "a", "w"},
	// เครือข่าย · พอร์ตและสาย
	{"port.down", "เครือข่าย · พอร์ตและสาย", "พอร์ตสวิตช์ดับ", "r", ""},
	{"port.slow", "เครือข่าย · พอร์ตและสาย", "ความเร็วพอร์ตตก", "r", ""},
	{"port.uplink", "เครือข่าย · พอร์ตและสาย", "อัปลิงก์ไม่เต็มความเร็ว", "a", ""},
	{"port.poe", "เครือข่าย · พอร์ตและสาย", "PoE ใกล้เต็ม", "a", ""},
	{"port.new", "เครือข่าย · พอร์ตและสาย", "พอร์ตใหม่ถูกเสียบ", "a", ""},
	// เครือข่าย · ไวไฟและผู้ใช้
	{"wifi.off", "เครือข่าย · ไวไฟและผู้ใช้", "ไวไฟถูกปิด", "r", ""},
	{"wifi.util", "เครือข่าย · ไวไฟและผู้ใช้", "ช่องสัญญาณแออัด", "a", ""},
	{"wifi.ch", "เครือข่าย · ไวไฟและผู้ใช้", "ช่องสัญญาณเปลี่ยนเอง", "a", ""},
	{"wifi.empty", "เครือข่าย · ไวไฟและผู้ใช้", "ไซต์ไม่มีผู้ใช้เลย", "r", ""},
	{"wifi.spike", "เครือข่าย · ไวไฟและผู้ใช้", "ผู้ใช้พุ่งผิดปกติ", "a", ""},
	// เครือข่าย · อินเทอร์เน็ต
	{"wan.down", "เครือข่าย · อินเทอร์เน็ต", "เน็ตไซต์ล่ม", "q", ""},
	{"wan.ip", "เครือข่าย · อินเทอร์เน็ต", "IP ขาออกเปลี่ยน", "r", "d"},
	{"wan.api", "เครือข่าย · อินเทอร์เน็ต", "ต่อ Omada หรือ Ruijie ไม่ได้", "q", ""},
	// เครื่อง · ดิสก์และฮาร์ดแวร์
	{"pc.disk", "เครื่อง · ดิสก์และฮาร์ดแวร์", "ดิสก์ใกล้เต็ม", "r", "d"},
	{"pc.smart", "เครื่อง · ดิสก์และฮาร์ดแวร์", "ดิสก์สุขภาพแย่", "q", ""},
	{"pc.hw", "เครื่อง · ดิสก์และฮาร์ดแวร์", "ฮาร์ดแวร์ถูกถอดหรือเพิ่ม", "r", ""},
	{"pc.printer", "เครื่อง · ดิสก์และฮาร์ดแวร์", "ปริ้นเตอร์หายจากเครื่อง", "a", "d"},
	{"pc.spec", "เครื่อง · ดิสก์และฮาร์ดแวร์", "สเปกเครื่องเปลี่ยน", "r", ""},
	// เครื่อง · ความปลอดภัย
	{"sec.av", "เครื่อง · ความปลอดภัย", "แอนตี้ไวรัสถูกปิด", "r", "d"},
	{"sec.rt", "เครื่อง · ความปลอดภัย", "การป้องกันเรียลไทม์ปิด", "r", "d"},
	{"sec.sig", "เครื่อง · ความปลอดภัย", "ฐานข้อมูลไวรัสเก่า", "a", "d"},
	{"sec.crack", "เครื่อง · ความปลอดภัย", "เจอตัวแคร็ก", "r", ""},
	{"sec.usb", "เครื่อง · ความปลอดภัย", "USB แปลกหน้าถูกเสียบ", "a", ""},
	{"sec.domain", "เครื่อง · ความปลอดภัย", "เครื่องออกจากโดเมน", "r", ""},
	// เครื่อง · Windows และอัปเดต
	{"win.lic", "เครื่อง · Windows และอัปเดต", "Windows หรือ Office หมดอายุ", "a", "d"},
	{"win.grace", "เครื่อง · Windows และอัปเดต", "Activate ใกล้หมดเวลาผ่อนผัน", "r", "d"},
	{"win.patch", "เครื่อง · Windows และอัปเดต", "ค้างอัปเดตนาน", "r", "d"},
	{"win.upderr", "เครื่อง · Windows และอัปเดต", "อัปเดตล้มเหลวซ้ำ", "r", "d"},
	{"win.crit", "เครื่อง · Windows และอัปเดต", "มีแพตช์ความรุนแรงสูงค้าง", "r", "d"},
	{"win.eol", "เครื่อง · Windows และอัปเดต", "Windows รุ่นหมดซัพพอร์ต", "a", "w"},
	{"win.boot", "เครื่อง · Windows และอัปเดต", "ไม่รีบูตนานเกินไป", "a", "d"},
	{"win.err", "เครื่อง · Windows และอัปเดต", "error ระบบเยอะผิดปกติ", "a", "d"},
	// เครื่อง · การเชื่อมต่อ
	{"pc.offline", "เครื่อง · การเชื่อมต่อ", "เครื่องติดดาวหลุดผิดปกติ", "q", ""},
	{"pc.new", "เครื่อง · การเชื่อมต่อ", "เครื่องใหม่เข้าระบบ", "r", ""},
	{"pc.stale", "เครื่อง · การเชื่อมต่อ", "เครื่องหยุดส่งข้อมูล", "r", ""},
	{"pc.oldver", "เครื่อง · การเชื่อมต่อ", "เครื่องใช้เวอร์ชันเก่า", "r", "w"},
	{"pc.gone", "เครื่อง · การเชื่อมต่อ", "เครื่องหายเกิน 30 วัน", "a", "d"},
	{"pc.ipmac", "เครื่อง · การเชื่อมต่อ", "IP หรือ MAC เปลี่ยน", "a", ""},
	// เครื่อง · ซอฟต์แวร์
	{"app.add", "เครื่อง · ซอฟต์แวร์", "มีโปรแกรมใหม่ถูกติดตั้ง", "a", "d"},
	{"app.del", "เครื่อง · ซอฟต์แวร์", "โปรแกรมถูกถอดออก", "r", "d"},
	{"app.deny", "เครื่อง · ซอฟต์แวร์", "เจอโปรแกรมในบัญชีต้องห้าม", "r", ""},
	// งานและตัวแอปเอง
	{"sys.script", "งานและตัวแอปเอง", "สคริปต์เสร็จหรือล้มเหลว", "r", ""},
	{"sys.funnel", "งานและตัวแอปเอง", "ลิงก์ดูบนมือถือล่ม", "a", ""},
	{"sys.update", "งานและตัวแอปเอง", "RemoteDesk มีเวอร์ชันใหม่", "a", ""},
	// สรุปรวม
	{"sum.day", "สรุปรวม", "สรุปเช้า", "q", ""},
	{"sum.week", "สรุปรวม", "สรุปสัปดาห์", "a", ""},
	{"sum.month", "สรุปรวม", "สรุปเดือน", "a", ""},
}

var evByKey = func() map[string]evDef {
	m := map[string]evDef{}
	for _, d := range evDefs {
		m[d.Key] = d
	}
	return m
}()

// หัวข้อไหนมีเกณฑ์ให้ปรับบ้าง — หน้าตั้งค่าใช้สร้างช่องกรอก
var evNums = map[string][]string{
	"net.load":   {"devcpu", "devmem"},
	"port.poe":   {"poeW"},
	"wifi.util":  {"chutil"},
	"wifi.spike": {"spike"},
	"pc.disk":    {"diskGB"},
	"pc.gone":    {"goneDays"},
	"pc.stale":   {"staleHours"},
	"sec.sig":    {"sigDays"},
	"win.grace":  {"graceDays"},
	"win.patch":  {"patchDays"},
	"win.boot":   {"bootDays"},
	"win.err":    {"err24"},
}

// ป้ายและหน่วยของเกณฑ์แต่ละตัว
var ntNumLabel = map[string][2]string{
	"devcpu":     {"CPU เกิน", "%"},
	"devmem":     {"RAM เกิน", "%"},
	"poeW":       {"PoE เกิน", "W"},
	"chutil":     {"ChUtil เกิน", "%"},
	"spike":      {"ผู้ใช้เกินปกติ", "%"},
	"diskGB":     {"เหลือน้อยกว่า", "GB"},
	"goneDays":   {"หายเกิน", "วัน"},
	"staleHours": {"เงียบเกิน", "ชม."},
	"sigDays":    {"ฐานไวรัสเก่าเกิน", "วัน"},
	"graceDays":  {"เหลือน้อยกว่า", "วัน"},
	"patchDays":  {"ไม่แพตช์เกิน", "วัน"},
	"bootDays":   {"ไม่รีบูตเกิน", "วัน"},
	"err24":      {"error เกิน", "ครั้ง/24ชม."},
}

// เกณฑ์ที่ปรับได้ (cfg.NotifyNum ทับค่าเหล่านี้)
var ntNumDefault = map[string]int{
	"devcpu": 85, "devmem": 85, "poeW": 150, "chutil": 70, "spike": 200,
	"diskGB": 10, "sigDays": 7, "patchDays": 45, "bootDays": 30,
	"err24": 200, "graceDays": 7, "goneDays": 30, "staleHours": 48,
}

func ntNum(k string) int {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if v, ok := cfg.NotifyNum[k]; ok && v > 0 {
		return v
	}
	return ntNumDefault[k]
}

// ---------- สถานะที่จำข้ามรอบและข้ามการรีสตาร์ต ----------

type ntStore struct {
	On   map[string]bool     `json:"on"`            // เตือนไปแล้ว รอกลับเป็นปกติ
	Val  map[string]string   `json:"val"`           // ค่าที่จำไว้เทียบรอบหน้า
	Seen map[string]bool     `json:"seen"`          // เคยเห็นแล้ว
	Dig  map[string]string   `json:"dig,omitempty"` // สะสมรอส่งรวบ
	Msg  map[string]tgThread `json:"msg,omitempty"` // ข้อความของแต่ละเรื่อง ไว้แก้ทีหลัง
	Sent map[string]string   `json:"sent"`          // รอบสรุปล่าสุดที่ส่งไปแล้ว
}

var (
	ntMu sync.Mutex
	ntSt = ntStore{On: map[string]bool{}, Val: map[string]string{}, Seen: map[string]bool{},
		Dig: map[string]string{}, Sent: map[string]string{}}
)

func ntPath() string { return filepath.Join(filepath.Dir(cfgPath()), "notify-state.json") }

func ntLoad() {
	b, err := os.ReadFile(ntPath())
	if err != nil {
		return
	}
	var s ntStore
	if json.Unmarshal(b, &s) != nil {
		return
	}
	ntMu.Lock()
	defer ntMu.Unlock()
	if s.On != nil {
		ntSt.On = s.On
	}
	if s.Val != nil {
		ntSt.Val = s.Val
	}
	if s.Seen != nil {
		ntSt.Seen = s.Seen
	}
	if s.Sent != nil {
		ntSt.Sent = s.Sent
	}
	if s.Dig != nil {
		ntSt.Dig = s.Dig
	}
	ntSt.Msg = s.Msg
}

func ntSave() { // เรียกขณะถือ ntMu
	b, _ := json.Marshal(ntSt)
	os.WriteFile(ntPath(), b, 0o600)
}

// ntFire เตือนตอนเงื่อนไขเพิ่งเป็นจริง ครั้งเดียวจนกว่าจะหายไป
func ntFire(ev, id, msg string) {
	k := ev + "|" + id
	if !notifyOn(ev) || (muted() && evByKey[ev].Dig == "") {
		return // ยังไม่ได้แจ้งจริง ต้องไม่จำว่าแจ้งแล้ว ไม่งั้นจะขึ้น "กลับมาแล้ว" ลอยๆ
	}
	ntMu.Lock()
	if ntSt.On[k] {
		ntMu.Unlock()
		return
	}
	ntSt.On[k] = true
	ntSave()
	ntMu.Unlock()
	if d := evByKey[ev]; d.Dig != "" {
		ntDigest(ev, msg)
		return
	}
	notify(ev, msg)
}

// ntOff เคลียร์เมื่อกลับเป็นปกติ คืนค่า true ถ้าเคยเตือนไว้
func ntOff(ev, id string) bool {
	k := ev + "|" + id
	ntMu.Lock()
	defer ntMu.Unlock()
	was := ntSt.On[k]
	if was {
		delete(ntSt.On, k)
		ntSave()
	}
	return was
}

// ntChanged คืน true เมื่อค่าต่างจากรอบก่อน (รอบแรกที่เห็นไม่นับ)
func ntChanged(ev, id, val string) bool {
	k := ev + "|" + id
	ntMu.Lock()
	defer ntMu.Unlock()
	old, had := ntSt.Val[k]
	ntSt.Val[k] = val
	ntSave()
	return had && old != val
}

// ntFirst คืน true ครั้งแรกที่เห็นสิ่งนี้
func ntFirst(ev, id string) bool {
	k := ev + "|" + id
	ntMu.Lock()
	defer ntMu.Unlock()
	if ntSt.Seen[k] {
		return false
	}
	ntSt.Seen[k] = true
	ntSave()
	return true
}

// ntDigest เก็บบรรทัดไว้รวบส่งตามรอบของหัวข้อนั้น
func ntDigest(ev, line string) {
	if !notifyOn(ev) {
		return
	}
	ntMu.Lock()
	defer ntMu.Unlock()
	ntSt.Dig[ev] += line + "\n"
	ntSave()
}

// ntCollect หยิบทุกหัวข้อที่ถึงรอบออกมาเป็นข้อความเดียว รอบละครั้ง
func ntCollect(kind, stamp string) string {
	ntMu.Lock()
	if ntSt.Sent[kind] == stamp {
		ntMu.Unlock()
		return ""
	}
	keys := []string{}
	for ev, body := range ntSt.Dig {
		if (evByKey[ev].Dig == kind || ev == "night" && kind == "d") && strings.TrimSpace(body) != "" {
			keys = append(keys, ev)
		}
	}
	sort.Slice(keys, func(i, j int) bool {
		return keys[i] == "night" || keys[j] != "night" && evDefIdx(keys[i]) < evDefIdx(keys[j])
	})
	var sb strings.Builder
	for _, ev := range keys {
		lines := strings.Split(strings.TrimSpace(ntSt.Dig[ev]), "\n")
		title := evByKey[ev].Title
		if ev == "night" {
			title = "เมื่อคืน"
		}
		sb.WriteString("\n<b>" + esc(title) + "</b> · " + fmt.Sprint(len(lines)) + "\n")
		for i, l := range lines {
			if i == 8 {
				sb.WriteString(fmt.Sprintf("และอีก %d\n", len(lines)-8))
				break
			}
			sb.WriteString("· " + l + "\n")
		}
		delete(ntSt.Dig, ev)
	}
	ntSt.Sent[kind] = stamp
	ntSave()
	ntMu.Unlock()
	return sb.String()
}

func evDefIdx(key string) int {
	for i, d := range evDefs {
		if d.Key == key {
			return i
		}
	}
	return 999
}

// ค่าเริ่มต้นของแต่ละหัวข้อ = ชุด "จำเป็น"
func evDefaultOn(key string) bool {
	d, ok := evByKey[key]
	return ok && d.Lv == "q"
}

// ntToEssential ครั้งเดียวตอนอัปเป็น 1.55: คนที่ยังใช้ชุด "แนะนำ" เดิมทั้งชุด เปลี่ยนเป็น "จำเป็น"
// ใครเคยติ๊กเลือกเองแล้วไม่แตะ
func ntToEssential() {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if len(cfg.Notify) == 0 {
		return
	}
	for _, d := range evDefs {
		if v, ok := cfg.Notify[d.Key]; !ok || v != (d.Lv == "q" || d.Lv == "r") {
			return
		}
	}
	m := map[string]bool{}
	for _, d := range evDefs {
		m[d.Key] = d.Lv == "q"
	}
	cfg.Notify = m
	saveCfg()
}

var _ = time.Now
