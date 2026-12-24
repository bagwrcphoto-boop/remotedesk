package main

import (
	"fmt"
	"strconv"
	"strings"
	"time"
)

// ---------- ตัวตรวจทุกเรื่อง เดินรอบละ 2 นาที ----------

func ntLoop() {
	ntLoad()
	time.Sleep(45 * time.Second) // รอให้ดึงข้อมูลรอบแรกเสร็จก่อน
	for {
		ntRun()
		time.Sleep(2 * time.Minute)
	}
}

func ntActive() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return (cfg.Telegram.Token != "" && cfg.Telegram.ChatID != "") ||
		(cfg.Line.Token != "" && cfg.Line.To != "")
}

func ntRun() {
	if !ntActive() {
		return
	}
	ntNet()
	ntPC()
	ntSys()
	ntSched()
}

func pct(a, b int) int {
	if b == 0 {
		return 0
	}
	return a * 100 / b
}

// ---------- เครือข่าย ----------

func omSnapshot() omadaSnap { omMu.Lock(); defer omMu.Unlock(); return omSnap }
func rjSnapshot() rjSnap    { rjMu.Lock(); defer rjMu.Unlock(); return rjSnapV }

func ntNet() {
	om := omSnapshot()
	rj := rjSnapshot()

	// ต่อคลาวด์ไม่ได้ — สำคัญที่สุด ถ้าไม่รู้จะเข้าใจผิดว่าเครือข่ายปกติ
	for name, e := range map[string]string{"Omada": om.Err, "Ruijie": rj.Err} {
		if e != "" {
			ntFire("wan.api", name, "⚠️ <b>ต่อ "+name+" ไม่ได้</b>\n"+esc(e)+"\nข้อมูลเครือข่ายที่เห็นอยู่จะไม่อัปเดตจนกว่าจะแก้")
		} else if ntOff("wan.api", name) {
			notify("wan.api", "✅ ต่อ "+name+" ได้แล้ว")
		}
	}

	for _, st := range om.Sites {
		ntNetSite(st.Name, st.Devices, len(st.Clients), st.ChUtil, st.PoEW)
		for _, d := range st.Devices {
			if !d.Online {
				continue
			}
			id := st.Name + "/" + d.MAC
			nm := esc(st.Name + " · " + d.Name)
			// พอร์ต
			for _, pt := range d.Ports {
				pid := fmt.Sprintf("%s/p%d", id, pt.Port)
				label := fmt.Sprintf("%s พอร์ต %d", nm, pt.Port)
				if pt.Up {
					if ntOff("port.down", pid) {
						notify("port.down", "✅ "+label+" กลับมาแล้ว")
					}
					if ntFirst("port.new", pid) {
						// ครั้งแรกที่เห็น ไม่ต้องเตือน แค่จำไว้
					} else if ntChanged("port.up", pid, "up") {
						ntFire("port.new", pid, "🔌 <b>พอร์ตใหม่ถูกเสียบ</b>\n"+label)
					}
					if pt.Speed > 0 {
						if ntChanged("port.speed", pid, strconv.Itoa(pt.Speed)) {
							ntFire("port.slow", pid, fmt.Sprintf("🐢 <b>ความเร็วพอร์ตเปลี่ยน</b>\n%s · %d Mbps", label, pt.Speed))
						} else {
							ntOff("port.slow", pid)
						}
					}
				} else {
					ntChanged("port.up", pid, "down")
					if pt.Peer != "" {
						ntFire("port.down", pid, "🔌 <b>พอร์ตสวิตช์ดับ</b>\n"+label+" (เคยต่อ "+esc(pt.Peer)+")")
					}
				}
			}
			// อัปลิงก์
			if d.UpSpeed > 0 && d.UpSpeed < 1000 {
				ntFire("port.uplink", id, fmt.Sprintf("🐢 <b>อัปลิงก์ไม่เต็มความเร็ว</b>\n%s · %d Mbps", nm, d.UpSpeed))
			} else {
				ntOff("port.uplink", id)
			}
			// ภาระตัวเครื่อง
			if d.CPU >= ntNum("devcpu") || d.Mem >= ntNum("devmem") {
				ntFire("net.load", id, fmt.Sprintf("📈 <b>อุปกรณ์ทำงานหนัก</b>\n%s · CPU %d%% · RAM %d%%", nm, d.CPU, d.Mem))
			} else {
				ntOff("net.load", id)
			}
			// เฟิร์มแวร์
			if d.Upgrade {
				ntFire("net.fw", id, nm+" ("+esc(d.Model)+")")
			} else {
				ntOff("net.fw", id)
			}
			// รีบูตเอง
			if u, ok := ntUptime(d.Uptime); ok {
				if old, had := ntPrevNum("net.uptime", id); had && u+10*time.Minute < old { // เผื่อค่าแกว่งเล็กน้อย
					ntFire("net.reboot", id+"/"+strconv.FormatInt(time.Now().Unix()/600, 10),
						"🔄 <b>อุปกรณ์รีบูตเอง</b>\n"+nm+" · เพิ่งเปิดมา "+humanDur(u))
				}
				ntSetNum("net.uptime", id, u)
			}
			// ไวไฟ
			for _, rd := range d.Radios {
				rid := id + "/" + rd.Band
				if !rd.On {
					ntFire("wifi.off", rid, "📡 <b>ไวไฟถูกปิด</b>\n"+nm+" · "+esc(rd.Band))
				} else {
					ntOff("wifi.off", rid)
					if rd.Ch > 0 && ntChanged("wifi.chv", rid, strconv.Itoa(rd.Ch)) {
						ntFire("wifi.ch", rid+"/"+strconv.Itoa(rd.Ch),
							fmt.Sprintf("📻 <b>ช่องสัญญาณเปลี่ยนเอง</b>\n%s · %s → ช่อง %d", nm, esc(rd.Band), rd.Ch))
					}
				}
			}
		}
	}
	for _, st := range rj.Sites {
		devs := rjDevs(st)
		for _, d := range st.Devices {
			if d.WanIP != "" && ntChanged("wan.ipv", st.Name+"/"+d.SN, d.WanIP) {
				ntFire("wan.ip", st.Name+"/"+d.SN+"/"+d.WanIP,
					"🌐 <b>IP ขาออกเปลี่ยน</b>\n"+esc(st.Name)+" · "+esc(d.WanIP))
			}
		}
		ntNetSite(st.Name, devs, len(st.Clients), 0, 0)
	}
}

// ntNetSite ตรวจเรื่องระดับไซต์ ใช้ร่วมกันทั้ง Omada และ Ruijie
func ntNetSite(site string, devs []omadaDev, clients, chUtil int, poeW float64) {
	// สแกนไซต์นี้ครั้งแรก = รู้จักทุกตัวที่เห็นตอนนี้ ไม่ใช่ของใหม่
	siteKnown := !ntFirst("net.firstrun", site)
	for _, d := range devs {
		id := site + "/" + d.MAC
		nm := esc(site + " · " + d.Name)
		if ntFirst("net.newdev", id) && siteKnown {
			ntFire("net.newdev", id, "🆕 <b>อุปกรณ์แปลกหน้าโผล่</b>\n"+nm+" ("+esc(d.Model)+")")
		}
	}
	ntNetIssues(site, devs)
	ntUsers(site, clients, time.Now())
	if chUtil > 0 && chUtil >= ntNum("chutil") {
		ntFire("wifi.util", site, fmt.Sprintf("📶 <b>ช่องสัญญาณแออัด</b>\n%s · ChUtil %d%%", esc(site), chUtil))
	} else if chUtil > 0 {
		ntOff("wifi.util", site)
	}
	if poeW > 0 && int(poeW) >= ntNum("poeW") {
		ntFire("port.poe", site, fmt.Sprintf("⚡ <b>PoE ใกล้เต็ม</b>\n%s · %.0f W", esc(site), poeW))
	} else if poeW > 0 {
		ntOff("port.poe", site)
	}
}

// ntUsers เทียบกับไซต์นั้นเอง ไม่ใช่เลขรอบก่อน
// ว่างเปล่า = วันนี้เคยมีคนใช้แล้วหายหมดติดกัน 3 รอบ ก่อนบ่ายสี่ (วันหยุดและหลังเลิกเรียนไม่เข้า)
// พุ่ง = เกินจำนวนสูงสุดของวันก่อนๆ ชัดเจน (คนเข้ามาตอนเช้าไม่เข้า)
func ntUsers(site string, n int, now time.Time) {
	day := now.Format("2006-01-02")
	ntMu.Lock()
	peak, _ := strconv.Atoi(ntSt.Val["wifi.peak|"+site])
	max, zero := 0, 0
	if f := strings.Split(ntSt.Val["wifi.day|"+site], "|"); len(f) == 3 {
		max, _ = strconv.Atoi(f[1])
		zero, _ = strconv.Atoi(f[2])
		if f[0] != day {
			if peak == 0 {
				peak = max
			} else if max > peak/3 { // วันหยุดไม่เอามาถ่วงค่าปกติ
				peak = (peak*3 + max) / 4
			}
			max, zero = 0, 0
		}
	}
	if n > 0 {
		zero = 0
	} else {
		zero++
	}
	if n > max {
		max = n
	}
	ntSt.Val["wifi.peak|"+site] = strconv.Itoa(peak)
	ntSt.Val["wifi.day|"+site] = fmt.Sprintf("%s|%d|%d", day, max, zero)
	ntSave()
	ntMu.Unlock()

	name := esc(siteNice(site))
	if n > 0 {
		ntOff("wifi.empty", site)
	} else if zero >= 3 && max >= 5 && now.Hour() >= offlineFrom && now.Hour() < 16 {
		ntFire("wifi.empty", site, fmt.Sprintf("👥 <b>%s ไม่มีคนใช้เน็ตเลย</b>\nวันนี้เคยมี %d เครื่อง", name, max))
	}
	if peak > 0 && n >= peak+20 && pct(n, peak) >= ntNum("spike") {
		ntFire("wifi.spike", site+"/"+day, fmt.Sprintf("👥 <b>%s คนใช้เยอะผิดปกติ</b>\n%d เครื่อง · ปกติสูงสุด %d", name, n, peak))
	}
}

func work() bool { h := time.Now().Hour(); return h >= offlineFrom && h < offlineTo }

// ntUptime แปลงข้อความ uptime ของอุปกรณ์เป็นช่วงเวลา แปลงไม่ได้ก็ไม่เตือน
func ntUptime(s string) (time.Duration, bool) {
	s = strings.ToLower(strings.TrimSpace(s))
	if s == "" {
		return 0, false
	}
	var d time.Duration
	ok := false
	for _, u := range []struct {
		suf string
		mul time.Duration
	}{{"d", 24 * time.Hour}, {"h", time.Hour}, {"m", time.Minute}} {
		for i := 0; i+1 < len(s); i++ {
			if string(s[i+1]) != u.suf || s[i] < '0' || s[i] > '9' {
				continue
			}
			j := i
			for j >= 0 && s[j] >= '0' && s[j] <= '9' {
				j--
			}
			if n, e := strconv.Atoi(s[j+1 : i+1]); e == nil {
				d += time.Duration(n) * u.mul
				ok = true
			}
			break
		}
	}
	return d, ok
}

func ntPrevNum(ev, id string) (time.Duration, bool) {
	ntMu.Lock()
	defer ntMu.Unlock()
	v, ok := ntSt.Val[ev+"|"+id]
	if !ok {
		return 0, false
	}
	n, e := strconv.ParseInt(v, 10, 64)
	return time.Duration(n), e == nil
}

func ntSetNum(ev, id string, d time.Duration) {
	ntMu.Lock()
	ntSt.Val[ev+"|"+id] = strconv.FormatInt(int64(d), 10)
	ntSave()
	ntMu.Unlock()
}
