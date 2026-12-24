package main

import (
	"fmt"
	"sort"
	"strings"
	"time"
)

// Windows รุ่นไหนหมดอัปเดตเมื่อไร (ตรงกับตารางที่หน้าเว็บใช้)
var eosHome = map[string]string{"21H2": "2023-10-10", "22H2": "2024-10-08", "23H2": "2025-11-11",
	"24H2": "2026-10-13", "25H2": "2027-10-12", "26H1": "2028-03-14"}
var eosEnt = map[string]string{"21H2": "2024-10-08", "22H2": "2025-10-14", "23H2": "2026-11-10",
	"24H2": "2027-10-12", "25H2": "2028-10-10"}

func str(r invRecord, k string) string { s, _ := r[k].(string); return s }
func num(r invRecord, k string) float64 {
	switch v := r[k].(type) {
	case float64:
		return v
	case string:
		var f float64
		fmt.Sscan(v, &f)
		return f
	}
	return 0
}
func sub(r invRecord, k string) map[string]any { m, _ := r[k].(map[string]any); return m }
func arr(r invRecord, k string) []any          { a, _ := r[k].([]any); return a }

func daysSince(s string) (int, bool) {
	for _, f := range []string{time.RFC3339, "2006-01-02T15:04:05", "2006-01-02 15:04:05", "2006-01-02"} {
		if t, err := time.Parse(f, strings.TrimSpace(s)); err == nil {
			return int(time.Since(t).Hours() / 24), true
		}
	}
	return 0, false
}

// ---------- เครื่องลูกข่าย ----------

func ntPC() {
	invMu.Lock()
	inv := invLoad()
	invMu.Unlock()
	cfgMu.Lock()
	labels := map[string]label{}
	for k, v := range cfg.Labels {
		labels[k] = v
	}
	deny := append([]string{}, cfg.NotifyDeny...)
	cfgMu.Unlock()

	for ip, r := range inv {
		name := str(r, "name")
		if name == "" {
			name = str(r, "host")
		}
		if l, ok := labels[ip]; ok && l.Name != "" {
			name = l.Name
		}
		id := ip
		nm := esc(name)
		if dup := 0; true {
			for _, o := range inv {
				on := str(o, "name")
				if on == "" {
					on = str(o, "host")
				}
				if on == name {
					dup++
				}
			}
			if dup > 1 {
				nm += " (" + esc(ip) + ")" // ชื่อซ้ำกันหลายเครื่อง ต้องบอก IP ด้วย
			}
		}

		// หยุดส่งข้อมูล / หายไปนาน
		if d, ok := daysSince(str(r, "received")); ok {
			if d >= ntNum("goneDays") {
				ntFire("pc.gone", id, fmt.Sprintf("%s · ไม่ส่งข้อมูลมา %d วัน", nm, d))
			} else {
				ntOff("pc.gone", id)
			}
			if h := d * 24; h >= ntNum("staleHours") && d < ntNum("goneDays") {
				ntFire("pc.stale", id, fmt.Sprintf("🔇 <b>เครื่องหยุดส่งข้อมูล</b>\n%s · เงียบมา %d วัน ข้อมูลที่เห็นเป็นของเก่า", nm, d))
			} else {
				ntOff("pc.stale", id)
			}
		}
		// เวอร์ชันเครื่องลูก
		if v := str(r, "ver"); v != "" && v != appVersion {
			ntFire("pc.oldver", id+"/"+appVersion, fmt.Sprintf("%s · %s (ล่าสุด %s)", nm, esc(v), appVersion))
		}
		// ดิสก์
		if free := num(r, "diskFreeGB"); free > 0 && int(free) <= ntNum("diskGB") {
			ntFire("pc.disk", id, fmt.Sprintf("%s · เหลือ %.0f GB", nm, free))
		} else if free > 0 {
			ntOff("pc.disk", id)
		}
		for _, d := range arr(r, "disks") {
			m, _ := d.(map[string]any)
			h, _ := m["health"].(string)
			if h != "" && !strings.EqualFold(h, "Healthy") && !strings.EqualFold(h, "OK") {
				n, _ := m["name"].(string)
				ntFire("pc.smart", id+"/"+n, "💽 <b>ดิสก์สุขภาพแย่</b>\n"+nm+" · "+esc(n)+" = "+esc(h)+"\nควรย้ายข้อมูลออกก่อนพัง")
			}
		}
		// ล็อกย้อนหลังที่มีอยู่ก่อนเปิดใช้ฟีเจอร์ ไม่ต้องเล่าซ้ำ — จำไว้เฉยๆ รอบแรก
		fresh := !ntFirst("pc.logbase", id)
		// ฮาร์ดแวร์เข้า-ออก
		for _, e := range arr(r, "devlog") {
			m, _ := e.(map[string]any)
			at := fmt.Sprint(m["at"])
			kind, _ := m["kind"].(string)
			act, _ := m["act"].(string)
			what, _ := m["b"].(string)
			if what == "" {
				what, _ = m["a"].(string)
			}
			verb := "เพิ่ม"
			if strings.Contains(strings.ToLower(act), "rem") || act == "-" {
				verb = "ถูกถอด"
			}
			if !ntFirst("pc.hwseen", id+"/"+at+"/"+what) || !fresh {
				continue // เคยเห็นแล้ว หรือเป็นของเก่าก่อนเปิดใช้
			}
			ntFire("pc.hw", id+"/"+at, "🧩 <b>ฮาร์ดแวร์"+verb+"</b>\n"+nm+" · "+esc(kind)+" "+esc(what))
		}
		// สเปกเปลี่ยน = เครื่องถูกสลับ
		spec := fmt.Sprintf("%s|%.0f|%s", str(r, "cpu"), num(r, "ramGB"), str(r, "serial"))
		if ntChanged("pc.specv", id, spec) {
			ntFire("pc.spec", id+"/"+spec, "🔁 <b>สเปกเครื่องเปลี่ยน</b>\n"+nm+" · อาจถูกสลับเครื่อง")
		}
		// IP / MAC
		if v := str(r, "lan") + "|" + str(r, "mac"); v != "|" && ntChanged("pc.netv", id, v) {
			ntFire("pc.ipmac", id+"/"+v, "🔀 <b>IP หรือ MAC เปลี่ยน</b>\n"+nm+" · "+esc(v))
		}
		// โดเมน / ผู้ใช้
		if v := str(r, "domain") + "|" + str(r, "user"); v != "|" && ntChanged("sec.domv", id, v) {
			ntFire("sec.domain", id+"/"+v, "🏢 <b>โดเมนหรือผู้ใช้เปลี่ยน</b>\n"+nm+" · "+esc(v))
		}
		// ปริ้นเตอร์
		if dv := sub(r, "dev"); dv != nil {
			pr, _ := dv["printers"].([]any)
			if ntChanged("pc.prn", id, fmt.Sprint(len(pr))) && len(pr) == 0 {
				ntFire("pc.printer", id, nm+" · ปริ้นเตอร์หายไปหมด")
			}
		}
		// ความปลอดภัย
		if df := sub(r, "defender"); df != nil {
			if av, ok := df["av"].(bool); ok && !av {
				ntFire("sec.av", id, nm+" · แอนตี้ไวรัสไม่ทำงาน")
			} else {
				ntOff("sec.av", id)
			}
			if rt, ok := df["rt"].(bool); ok && !rt {
				ntFire("sec.rt", id, nm+" · เกราะเรียลไทม์ถูกปิด")
			} else {
				ntOff("sec.rt", id)
			}
			if sg, _ := df["sig"].(string); sg != "" {
				if d, ok := daysSince(sg); ok && d >= ntNum("sigDays") {
					ntFire("sec.sig", id, fmt.Sprintf("%s · ฐานไวรัสเก่า %d วัน", nm, d))
				} else {
					ntOff("sec.sig", id)
				}
			}
		}
		if c := str(r, "crack"); c != "" && c != "0" && !strings.EqualFold(c, "false") {
			ntFire("sec.crack", id+"/"+c, "🏴 <b>เจอตัวแคร็ก</b>\n"+nm+" · "+esc(c))
		}
		if o := str(r, "ohook"); o != "" && o != "0" && !strings.EqualFold(o, "false") {
			ntFire("sec.crack", id+"/ohook", "🏴 <b>เจอ ohook</b>\n"+nm)
		}
		if us := sub(r, "usbSeen"); us != nil {
			for k := range us {
				if ntFirst("sec.usbv", id+"/"+k) && !ntFirst("sec.usbfirst", id) {
					ntFire("sec.usb", id+"/"+k, "🔌 <b>USB แปลกหน้าถูกเสียบ</b>\n"+nm+" · "+esc(k))
				}
			}
		}
		// ไลเซนส์
		for _, l := range arr(r, "lic") {
			m, _ := l.(map[string]any)
			st, _ := m["st"].(string)
			app, _ := m["app"].(string)
			if app == "" {
				app, _ = m["name"].(string)
			}
			g := 0
			if gv, ok := m["grace"].(float64); ok {
				g = int(gv)
			}
			switch {
			case strings.Contains(strings.ToLower(st), "notif") || strings.Contains(st, "หมดอายุ"):
				ntFire("win.lic", id+"/"+app, nm+" · "+esc(app)+" "+esc(st))
			case g > 0 && g <= ntNum("graceDays"):
				ntFire("win.grace", id+"/"+app, fmt.Sprintf("%s · %s เหลือ %d วัน", nm, esc(app), g))
			default:
				ntOff("win.lic", id+"/"+app)
				ntOff("win.grace", id+"/"+app)
			}
		}
		// อัปเดต
		if d, ok := daysSince(str(r, "lastPatch")); ok {
			if d >= ntNum("patchDays") {
				ntFire("win.patch", id, fmt.Sprintf("%s · ไม่แพตช์มา %d วัน", nm, d))
			} else {
				ntOff("win.patch", id)
			}
		}
		if e := str(r, "updErr"); e != "" {
			ntFire("win.upderr", id+"/"+e, nm+" · "+esc(e))
		} else {
			ntOff("win.upderr", id)
		}
		crit := 0
		for _, u := range arr(r, "pupd") {
			m, _ := u.(map[string]any)
			if s, _ := m["sev"].(string); strings.EqualFold(s, "critical") {
				crit++
			}
		}
		if crit > 0 {
			ntFire("win.crit", id, fmt.Sprintf("%s · แพตช์ critical ค้าง %d ตัว", nm, crit))
		} else {
			ntOff("win.crit", id)
		}
		if d, ok := daysSince(str(r, "lastBoot")); ok {
			if d >= ntNum("bootDays") {
				ntFire("win.boot", id, fmt.Sprintf("%s · ไม่รีบูตมา %d วัน", nm, d))
			} else {
				ntOff("win.boot", id)
			}
		}
		if n := int(num(r, "errors24h")); n >= ntNum("err24") {
			ntFire("win.err", id+"/"+time.Now().Format("2006-01-02"), fmt.Sprintf("%s · error %d รายการใน 24 ชม.", nm, n))
		}
		// Windows หมดซัพพอร์ต
		if v := str(r, "displayVersion"); v != "" {
			tbl := eosHome
			if strings.Contains(strings.ToLower(str(r, "os")), "enterprise") || strings.Contains(strings.ToLower(str(r, "os")), "education") {
				tbl = eosEnt
			}
			if ds, ok := tbl[v]; ok {
				if t, err := time.Parse("2006-01-02", ds); err == nil && time.Now().After(t) {
					ntFire("win.eol", id+"/"+v, nm+" · "+esc(str(r, "os"))+" "+esc(v)+" หมดอัปเดตแล้ว")
				} else {
					ntOff("win.eol", id+"/"+v)
				}
			}
		}
		// โปรแกรมเข้า-ออก
		for _, e := range arr(r, "applog") {
			m, _ := e.(map[string]any)
			at := fmt.Sprint(m["at"])
			for _, k := range []string{"added", "removed"} {
				v, _ := m[k].(string)
				if v == "" {
					continue
				}
				if !ntFirst("app.seen", id+"/"+at+"/"+k+"/"+v) || !fresh {
					continue // ของเก่าก่อนเปิดใช้ หรือเคยเตือนไปแล้ว
				}
				if k == "added" {
					ntFire("app.add", id+"/"+at+"/"+v, "📦 <b>ติดตั้งโปรแกรมใหม่</b>\n"+nm+" · "+esc(v))
					for _, bad := range deny {
						if bad != "" && strings.Contains(strings.ToLower(v), strings.ToLower(bad)) {
							ntFire("app.deny", id+"/"+at+"/"+v, "🚫 <b>เจอโปรแกรมต้องห้าม</b>\n"+nm+" · "+esc(v))
						}
					}
				} else {
					ntFire("app.del", id+"/"+at+"/"+v, "🗑 <b>โปรแกรมถูกถอดออก</b>\n"+nm+" · "+esc(v))
				}
			}
		}
	}
}

// ---------- ตัวแอปเอง ----------

func ntSys() {
	if mobileOn() {
		ntOff("sys.funnel", "x")
	} else if ntSt.Seen["sys.funnelwas|x"] {
		ntFire("sys.funnel", "x", "📵 <b>ลิงก์ดูบนมือถือล่ม</b>\nเปิดหน้าตั้งค่า → ดูบนมือถือ เพื่อเปิดใหม่")
	}
	if mobileOn() {
		ntFirst("sys.funnelwas", "x")
	}
	if rel, err := fetchRelease(); err == nil && rel != nil && newer(rel.Version, appVersion) {
		ntFire("sys.update", rel.Version, "⬆️ <b>RemoteDesk "+esc(rel.Version)+" ออกแล้ว</b>\nตอนนี้เครื่องนี้ใช้ "+appVersion)
	}
}

// ---------- สรุปตามรอบ ----------

func ntSched() {
	now := time.Now()
	if now.Hour() != 8 || now.Minute() >= 15 {
		return // ส่งสรุปตอนเช้าแปดโมง
	}
	ntFlush("d", now.Format("2006-01-02"), "☀️ <b>สรุปเช้า</b> · "+now.Format("2 Jan 2006"))
	if now.Weekday() == time.Monday {
		y, w := now.ISOWeek()
		ntFlush("w", fmt.Sprintf("%d-%d", y, w), "🗓 <b>สรุปสัปดาห์</b>")
	}
	if now.Day() == 1 {
		ntFlush("m", now.Format("2006-01"), "📅 <b>สรุปเดือน</b>")
	}
	if notifyOn("sum.day") {
		ntDaySummary(now)
	}
}

func ntDaySummary(now time.Time) {
	ntMu.Lock()
	if ntSt.Sent["sum.day"] == now.Format("2006-01-02") {
		ntMu.Unlock()
		return
	}
	ntSt.Sent["sum.day"] = now.Format("2006-01-02")
	ntSave()
	ntMu.Unlock()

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
	netOff := []string{}
	for _, s := range omSnapshot().Sites {
		for _, d := range s.Devices {
			if !d.Online {
				netOff = append(netOff, s.Name+"/"+d.Name)
			}
		}
	}
	for _, s := range rjSnapshot().Sites {
		for _, d := range s.Devices {
			if !d.Online {
				netOff = append(netOff, s.Name+"/"+d.Name)
			}
		}
	}
	sort.Strings(netOff)
	msg := fmt.Sprintf("☀️ <b>สรุปเช้า</b> · %s\nเครื่อง: ออนไลน์ %d · ออฟไลน์ %d · ในระบบ %d",
		now.Format("2 Jan 2006"), on, off, len(inv))
	if len(netOff) == 0 {
		msg += "\nเครือข่าย: ปกติทุกไซต์"
	} else {
		show := netOff
		if len(show) > 6 {
			show = show[:6]
		}
		msg += fmt.Sprintf("\nเครือข่าย: หลุด %d ตัว · %s", len(netOff), esc(strings.Join(show, ", ")))
	}
	notify("sum.day", msg)
}
