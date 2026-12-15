package main

// อุปกรณ์ต่อพ่วงของเครื่องลูก: เทียบกับรอบก่อน → บันทึกการเปลี่ยนแปลง (devlog) และจำ USB ที่เคยเห็น (usbSeen)

import (
	"fmt"
	"math"
	"sort"
	"time"
)

func devOf(r invRecord) map[string]any {
	if d, ok := r["dev"].(map[string]any); ok {
		return d
	}
	return nil
}

func devList(d map[string]any, k string) []map[string]any {
	var out []map[string]any
	switch v := d[k].(type) {
	case []any:
		for _, x := range v {
			if m, ok := x.(map[string]any); ok {
				out = append(out, m)
			}
		}
	case map[string]any: // ConvertTo-Json ส่งรายการเดียวเป็น object
		out = append(out, v)
	}
	return out
}

func batHealth(d map[string]any) float64 {
	b, ok := d["battery"].(map[string]any)
	if !ok {
		return -1
	}
	de, _ := b["design"].(float64)
	fu, _ := b["full"].(float64)
	if de <= 0 || fu <= 0 {
		return -1
	}
	return math.Min(100, math.Round(fu/de*100))
}

func devDiff(prev, cur invRecord) {
	now := time.Now()
	pd, cd := devOf(prev), devOf(cur)
	var log []any
	if l, ok := prev["devlog"].([]any); ok {
		log = l
	}
	add := func(kind, act, a, b string) {
		log = append(log, map[string]any{"at": now.Format(time.RFC3339), "kind": kind, "act": act, "a": a, "b": b})
	}
	// USB ที่เคยเห็น (เก็บ 30 วัน) — ใช้แสดง "ถอดออกแล้ว · เห็นล่าสุด"
	seen := map[string]any{}
	if s, ok := prev["usbSeen"].(map[string]any); ok {
		for k, v := range s {
			if m, ok := v.(map[string]any); ok {
				if t, e := time.Parse(time.RFC3339, fmt.Sprint(m["last"])); e == nil && now.Sub(t) < 30*24*time.Hour {
					seen[k] = m
				}
			}
		}
	}
	if cd != nil {
		for _, u := range devList(cd, "usb") {
			id := fmt.Sprint(u["id"])
			seen[id] = map[string]any{"name": u["name"], "maker": u["maker"], "cls": u["cls"], "last": now.Format(time.RFC3339)}
		}
	}
	if len(seen) > 0 {
		cur["usbSeen"] = seen
	}
	if pd != nil && cd != nil {
		set := func(d map[string]any, k string, key func(map[string]any) string) map[string]string {
			m := map[string]string{}
			for _, x := range devList(d, k) {
				m[key(x)] = fmt.Sprint(x["name"])
			}
			return m
		}
		diff := func(kind string, a, b map[string]string) {
			var gone, new_ []string
			for k, v := range a {
				if _, ok := b[k]; !ok {
					gone = append(gone, v)
				}
			}
			for k, v := range b {
				if _, ok := a[k]; !ok {
					new_ = append(new_, v)
				}
			}
			sort.Strings(gone)
			sort.Strings(new_)
			for len(gone) > 0 && len(new_) > 0 && kind == "monitor" {
				add(kind, "chg", gone[0], new_[0])
				gone, new_ = gone[1:], new_[1:]
			}
			for _, x := range new_ {
				add(kind, "add", x, "")
			}
			for _, x := range gone {
				add(kind, "rem", x, "")
			}
		}
		both := func(k string) bool { _, a := pd[k]; _, b := cd[k]; return a && b }
		if both("printers") {
			k := func(m map[string]any) string { return fmt.Sprint(m["name"]) }
			diff("printer", set(pd, "printers", k), set(cd, "printers", k))
		}
		if both("monitors") {
			k := func(m map[string]any) string { return fmt.Sprint(m["name"], "|", m["serial"]) }
			diff("monitor", set(pd, "monitors", k), set(cd, "monitors", k))
		}
		// แบตลดลงตั้งแต่ 5 จุดจากค่าที่บันทึกไว้ครั้งล่าสุด
		h := batHealth(cd)
		base, ok := prev["batMark"].(float64)
		if !ok {
			base = batHealth(pd)
		}
		if h >= 0 {
			if base >= 0 && base-h >= 5 {
				add("battery", "chg", fmt.Sprint(base), fmt.Sprint(h))
				base = h
			}
			if base < 0 {
				base = h
			}
			cur["batMark"] = base
		}
	}
	if len(log) > 40 {
		log = log[len(log)-40:]
	}
	if len(log) > 0 {
		cur["devlog"] = log
	}
}
