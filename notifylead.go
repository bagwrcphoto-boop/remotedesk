package main

import (
	"net"
	"net/http"
	"net/netip"
	"sync"
	"time"
)

// ---------- ผู้ดูแลหลายเครื่อง: ส่งแจ้งเตือนจากเครื่องเดียว ----------
// ทุกเครื่องตรวจและจำสถานะเหมือนกัน แต่เครื่องที่ IP น้อยสุดในกลุ่มที่ยังติดต่อกันได้เป็นคนส่ง
// เครื่องนั้นปิดไปเกิน leadTTL เครื่องถัดไปรับช่วงเอง · ติดต่อกันไม่ได้ = ต่างคนต่างส่ง (ซ้ำดีกว่าเงียบ)

const (
	leadTTL    = 100 * time.Second
	leadHeader = "X-RD-Bot"
)

var (
	leadMu   sync.Mutex
	leadSeen = map[string]time.Time{} // IP เครื่องผู้ดูแลอื่นที่ส่งแจ้งเตือนได้ → ติดต่อได้ล่าสุด
)

func tgReady() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.Telegram.Token != "" && cfg.Telegram.ChatID != ""
}

func leadNote(ip string, ready bool) {
	leadMu.Lock()
	defer leadMu.Unlock()
	if ready {
		leadSeen[ip] = time.Now()
	} else {
		delete(leadSeen, ip)
	}
}

func leadFromRequest(r *http.Request) {
	if ip, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		leadNote(ip, r.Header.Get(leadHeader) == "1")
	}
}

func isLeader() bool {
	syncLnMu.Lock()
	me, _, _ := net.SplitHostPort(syncLnAddr)
	syncLnMu.Unlock()
	return leadWins(me, time.Now())
}

func leadWins(me string, now time.Time) bool {
	mine, err := netip.ParseAddr(me)
	if err != nil {
		return true
	}
	leadMu.Lock()
	defer leadMu.Unlock()
	for ip, at := range leadSeen {
		if now.Sub(at) > leadTTL {
			continue
		}
		if o, err := netip.ParseAddr(ip); err == nil && o.Less(mine) {
			return false
		}
	}
	return true
}
