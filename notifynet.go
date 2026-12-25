package main

import (
	"fmt"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
)

// ---------- รวมอุปกรณ์ที่หลุดพร้อมกันเป็นเรื่องเดียว ----------

// หลุดมานานกว่านี้ถือว่าเป็นของค้าง ไม่นับเป็นเรื่องที่ต้องรีบดู
const netOldAfter = 7 * 24 * time.Hour

type netIssue struct {
	Site  string // ชื่อที่แสดง
	Part  string // "ชั้น 4" / ชื่ออุปกรณ์ / "" = ทั้งไซต์
	Whole bool   // หลุดครบทุกตัวในส่วนนั้น
	Devs  []string
	Root  string // สวิตช์ที่หลุดก่อนเพื่อน
	Since int64  // ms, 0 = ไม่รู้
}

var (
	reFloor = regexp.MustCompile(`(?i)FL(\d+)`)
	rePKN   = regexp.MustCompile(`^PKN_Network_\s*0*(\d+)$`)
)

func siteNice(s string) string {
	if m := rePKN.FindStringSubmatch(strings.TrimSpace(s)); m != nil {
		return "PKN อาคาร " + m[1]
	}
	return strings.TrimSpace(s)
}

func (i netIssue) old() bool {
	return isOldMs(i.Since)
}

// ev หัวข้อที่ใช้เตือน ไซต์ล่ม = อุปกรณ์หลุดครบทุกตัวเท่านั้น ไม่ดูจากปริมาณข้อมูล
// (ช่วงคนใช้น้อยข้อมูลเป็นศูนย์ได้ทั้งที่เน็ตปกติ)
func (i netIssue) ev() string {
	switch {
	case i.Whole && i.Part == "":
		return "wan.down"
	case i.Whole && len(i.Devs) > 1, len(i.Devs) >= 3:
		return "net.site"
	}
	return "net.down"
}

func (i netIssue) key() string { return i.Site + "/" + i.Part }

func (i netIssue) place() string { return strings.TrimSpace(i.Site + " " + i.Part) }

func (i netIssue) title() string {
	switch {
	case i.Whole && i.Part == "":
		return i.Site + " เน็ตหลุดทั้งไซต์"
	case i.Whole && len(i.Devs) > 1:
		return i.place() + " เน็ตหลุดทั้งชั้น"
	case len(i.Devs) > 1:
		return fmt.Sprintf("%s หลุด %d ตัว", i.place(), len(i.Devs))
	}
	return i.Site + " " + i.Devs[0] + " หลุด"
}

// cause บอกต้นเหตุเมื่อมีสวิตช์หลุดก่อนตัวอื่นเท่านั้น
func (i netIssue) cause() string {
	if i.Whole && i.Part == "" {
		return fmt.Sprintf("อุปกรณ์หลุดครบทั้ง %d ตัว อาจไฟดับหรือเน็ตล่ม", len(i.Devs))
	}
	if i.Root == "" {
		return ""
	}
	return "สวิตช์ " + i.Root + " หลุดก่อน"
}

func floorOf(name string) string {
	if m := reFloor.FindStringSubmatch(name); m != nil {
		return "ชั้น " + strings.TrimLeft(m[1], "0")
	}
	return ""
}

func isOldMs(ms int64) bool { return ms > 0 && time.Since(time.UnixMilli(ms)) > netOldAfter }

func netIssues(site string, devs []omadaDev) []netIssue {
	all, off, nOff := map[string]int{}, map[string][]omadaDev{}, 0
	for _, d := range devs {
		f := floorOf(d.Name)
		all[f]++
		if !d.Online {
			nOff++
			off[f] = append(off[f], d)
		}
	}
	mk := func(part string, whole bool, ds []omadaDev) netIssue {
		is := netIssue{Site: siteNice(site), Part: part, Whole: whole}
		first := omadaDev{}
		fresh := false // มีตัวที่เพิ่งหลุด ตัวที่ค้างมานานต้องไม่ลากเวลาเริ่มย้อนไปไกล
		for _, d := range ds {
			fresh = fresh || !isOldMs(d.LastSeen)
		}
		for _, d := range ds {
			is.Devs = append(is.Devs, d.Name)
			if d.LastSeen > 0 && !(fresh && isOldMs(d.LastSeen)) && (is.Since == 0 || d.LastSeen < is.Since) {
				is.Since, first = d.LastSeen, d
			}
		}
		if len(ds) > 1 && first.Type == "switch" {
			is.Root = first.Name
		}
		sort.Strings(is.Devs)
		return is
	}
	out := []netIssue{}
	if nOff > 1 && nOff == len(devs) {
		return append(out, mk("", true, devs))
	}
	for f, ds := range off {
		// ตัวที่หลุดค้างมานานแยกออก ไม่ให้เวลาเริ่มของเรื่องใหม่เพี้ยน
		fresh := []omadaDev{}
		for _, d := range ds {
			if one := mk(d.Name, false, []omadaDev{d}); f == "" || one.old() {
				out = append(out, one)
			} else {
				fresh = append(fresh, d)
			}
		}
		if len(fresh) == 1 {
			out = append(out, mk(fresh[0].Name, false, fresh))
		} else if len(fresh) > 1 {
			out = append(out, mk(f, len(ds) == all[f], fresh))
		}
	}
	sort.Slice(out, func(a, b int) bool {
		if len(out[a].Devs) != len(out[b].Devs) {
			return len(out[a].Devs) > len(out[b].Devs)
		}
		return out[a].key() < out[b].key()
	})
	return out
}

func rjDevs(st rjSite) []omadaDev {
	out := make([]omadaDev, 0, len(st.Devices))
	for _, d := range st.Devices {
		out = append(out, omadaDev{Name: d.Name, MAC: d.MAC, Type: d.Type, Model: d.Model, Online: d.Online, Clients: d.Clients, LastSeen: d.LastSeen})
	}
	return out
}

// ntNetIssues เตือนทีละเรื่อง: เกิดครั้งแรก / ลามเป็นทั้งชั้น / กลับมา
func ntNetIssues(site string, devs []omadaDev) {
	if len(devs) == 0 {
		return
	}
	pre := "net.issue|" + siteNice(site) + "/"
	now := map[string]netIssue{}
	covered := map[string]string{} // อุปกรณ์ → เรื่องที่มันอยู่ตอนนี้
	for _, is := range netIssues(site, devs) {
		now["net.issue|"+is.key()] = is
		for _, d := range is.Devs {
			covered[d] = "net.issue|" + is.key()
		}
	}
	quiet := muted()
	type gone struct {
		key, ev, place, left string
		since                int64
	}
	var fire []netIssue
	var back []gone
	known := map[string]bool{}
	merged := map[string]string{} // เรื่องเล็ก → เรื่องใหญ่ที่กลืนไป

	ntMu.Lock()
	for k := range ntSt.On { // ของเดิมก่อน 1.52 จำทีละตัว ล้างทิ้ง
		if strings.HasPrefix(k, "net.down|"+site+"/") || k == "net.site|"+site || k == "wan.down|"+site {
			delete(ntSt.On, k)
		}
	}
	// ค่าที่จำ: เริ่ม(ms)|ขนาด|ชื่อเต็ม
	for k, v := range ntSt.Val {
		if !strings.HasPrefix(k, pre) {
			continue
		}
		if _, still := now[k]; still {
			continue
		}
		delete(ntSt.Val, k)
		f := strings.SplitN(v, "|", 3)
		if len(f) != 3 || f[1] == "old" {
			continue
		}
		part := strings.TrimPrefix(k, pre)
		if _, site := now[pre]; site || covered[part] != "" {
			if merged[k] = covered[part]; site {
				merged[k] = pre
			}
			continue // ลามไปรวมอยู่ในเรื่องที่ใหญ่กว่า ยังไม่ได้กลับมาจริง
		}
		// เรื่องใหญ่กลับมาแต่ยังเหลือบางตัว: บอกครั้งเดียวว่าเหลืออะไร แล้วไม่เตือนตัวนั้นซ้ำ
		left := []string{}
		for nk, is := range now {
			if !is.old() && (part == "" || floorOf(is.Devs[0]) == part) {
				left = append(left, is.Devs...)
				known[nk] = true
			}
		}
		ms, _ := strconv.ParseInt(f[0], 10, 64)
		if n := len(left); n > 4 {
			left = append(left[:4], fmt.Sprintf("และอีก %d", n-4))
		}
		back = append(back, gone{k, map[string]string{"site": "wan.down", "whole": "net.site", "many": "net.site", "one": "net.down"}[f[1]],
			f[2], strings.Join(left, ", "), ms})
	}
	for k, is := range now {
		size := "one"
		if is.old() {
			size = "old"
		} else if is.ev() == "wan.down" {
			size = "site"
		} else if is.Whole {
			size = "whole"
		} else if len(is.Devs) >= 3 {
			size = "many"
		}
		had := ""
		if f := strings.SplitN(ntSt.Val[k], "|", 3); len(f) == 3 {
			had = f[1]
		}
		if had == size || had == "whole" || had == "site" || (had != "" && size != "whole") {
			continue
		}
		if (quiet || !notifyOn(is.ev())) && size != "old" && !known[k] {
			continue // ปิดเสียงอยู่ ยังไม่นับว่าเตือนแล้ว เปิดเสียงเมื่อไหร่ถ้ายังหลุดจะเตือน
		}
		ntSt.Val[k] = fmt.Sprintf("%d|%s|%s", is.Since, size, is.place())
		if size != "old" && !known[k] {
			fire = append(fire, is)
		}
	}
	ntSave()
	ntMu.Unlock()

	for _, g := range back {
		thClose(g.key, g.ev, g.place, g.since, g.left)
	}
	for _, is := range fire {
		thOpen("net.issue|"+is.key(), is.ev(), tgThread{Title: is.title(), Place: is.place(), Cause: is.cause(), Since: is.Since})
	}
	for k, into := range merged {
		thDrop(k, into)
	}
}

func issueAlert(is netIssue) string {
	s := "🔴 <b>" + esc(is.title()) + "</b>"
	if c := is.cause(); c != "" {
		s += "\n" + esc(c)
	}
	if is.Since > 0 {
		s += "\nตั้งแต่ " + sinceText(is.Since)
	}
	return s
}

func sinceText(ms int64) string {
	t := time.UnixMilli(ms)
	if t.Format("2006-01-02") == time.Now().Format("2006-01-02") {
		return t.Format("15:04") + " น."
	}
	return t.Format("02/01 15:04") + " น."
}
