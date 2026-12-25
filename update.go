package main

// อัปเดตอัตโนมัติจาก GitHub: github.com/bagwrcphoto-boop/remotedesk (โฟลเดอร์ release/)
// version.json บอกเวอร์ชัน ขนาด และ SHA-256 ของ RemoteDesk.exe → ดาวน์โหลด ตรวจ แล้วสลับไฟล์เมื่อผู้ใช้กดอัปเดต

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"time"
)

const updateBase = "https://raw.githubusercontent.com/bagwrcphoto-boop/remotedesk/main/release/"

type relInfo struct {
	Version string `json:"version"`
	SHA256  string `json:"sha256"`
	Size    int64  `json:"size"`
	Notes   string `json:"notes"`
	// ที่อยู่ลิงก์ (Funnel) ที่ฝังใน release/RemoteDesk-Client.exe บน GitHub
	ClientURL string `json:"clientUrl,omitempty"`
}

var (
	verRe = regexp.MustCompile(`^\d+\.\d+\.\d+$`)
	shaRe = regexp.MustCompile(`^[0-9a-f]{64}$`)
)

// newer: a ใหม่กว่า b ไหม (รูปแบบ x.y.z)
func newer(a, b string) bool {
	pa, pb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < 3; i++ {
		x, _ := strconv.Atoi(pa[i])
		y, _ := strconv.Atoi(pb[i])
		if x != y {
			return x > y
		}
	}
	return false
}

func fetchRelease() (*relInfo, error) {
	c := &http.Client{Timeout: 15 * time.Second}
	res, err := c.Get(updateBase + "version.json?t=" + strconv.FormatInt(time.Now().Unix()/300, 10))
	if err != nil {
		return nil, fmt.Errorf("เช็กอัปเดตไม่ได้ (ไม่มีอินเทอร์เน็ต?)")
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("เช็กอัปเดตไม่ได้ (%d)", res.StatusCode)
	}
	var r relInfo
	if json.NewDecoder(io.LimitReader(res.Body, 1<<16)).Decode(&r) != nil || !verRe.MatchString(r.Version) || !shaRe.MatchString(r.SHA256) || r.Size < 1<<20 || r.Size > 200<<20 {
		return nil, fmt.Errorf("ข้อมูลอัปเดตไม่ถูกต้อง")
	}
	return &r, nil
}

// GET → เช็กเวอร์ชัน · POST {apply:true} → ดาวน์โหลด ตรวจ สลับไฟล์ แล้วเปิดตัวใหม่
func apiUpdate(w http.ResponseWriter, r *http.Request) {
	rel, err := fetchRelease()
	if err != nil {
		if r.Method == http.MethodPost {
			fail(w, err.Error())
		} else {
			writeJSON(w, map[string]any{"current": appVersion, "available": false, "error": err.Error()})
		}
		return
	}
	avail := newer(rel.Version, appVersion)
	if r.Method != http.MethodPost {
		writeJSON(w, map[string]any{"current": appVersion, "latest": rel.Version, "available": avail, "notes": rel.Notes})
		return
	}
	if !avail {
		fail(w, "เป็นเวอร์ชันล่าสุดแล้ว")
		return
	}
	if runtime.GOOS != "windows" {
		fail(w, "อัปเดตอัตโนมัติรองรับเฉพาะ Windows — ดาวน์โหลดเองที่ github.com/bagwrcphoto-boop/remotedesk")
		return
	}
	if err := applyUpdate(rel); err != nil {
		fail(w, err.Error())
		return
	}
	writeJSON(w, map[string]any{"ok": true, "version": rel.Version})
	go func() { time.Sleep(800 * time.Millisecond); os.Exit(0) }()
}

func applyUpdate(rel *relInfo) error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	tmp := exe + ".new"
	if err := downloadVerified(rel, tmp); err != nil {
		return err
	}
	old := exe + ".old"
	os.Remove(old)
	if _, err := os.Stat(exe); os.IsNotExist(err) {
		// ไฟล์โปรแกรมเดิมหายไปแล้ว (ถูกย้าย/ลบ/โปรแกรมกันไวรัสกักไว้ ระหว่างที่ยังเปิดอยู่) → วางตัวใหม่แทนที่เลย
		if err := os.Rename(tmp, exe); err != nil {
			os.Remove(tmp)
			return fmt.Errorf("วางไฟล์ใหม่ไม่ได้: %v", err)
		}
		if err := startDetached(exe, "--after-update"); err != nil {
			return fmt.Errorf("เปิดเวอร์ชันใหม่ไม่ได้: %v", err)
		}
		return nil
	}
	if err := os.Rename(exe, old); err != nil { // Windows ยอมให้เปลี่ยนชื่อไฟล์ที่กำลังรันได้
		os.Remove(tmp)
		return fmt.Errorf("สลับไฟล์ไม่ได้: %v", err)
	}
	if err := os.Rename(tmp, exe); err != nil {
		os.Rename(old, exe)
		os.Remove(tmp)
		return fmt.Errorf("สลับไฟล์ไม่ได้: %v", err)
	}
	// เปิดตัวใหม่เลย ตัวใหม่จะรอให้ตัวนี้ปิดแล้วปล่อยพอร์ตก่อน (--after-update)
	if err := startDetached(exe, "--after-update"); err != nil {
		os.Rename(exe, tmp)
		os.Rename(old, exe)
		return fmt.Errorf("เปิดเวอร์ชันใหม่ไม่ได้: %v", err)
	}
	return nil
}

// ดาวน์โหลด RemoteDesk.exe จาก GitHub แล้วตรวจขนาด/SHA-256 ตาม version.json
// ดาวน์โหลดแล้วตรวจขนาด/SHA-256 · ถ้าไม่ตรง (มักเกิดจากแคชของ GitHub ยังเป็นไฟล์เก่า) ลองใหม่อีกสองครั้ง
func downloadVerified(rel *relInfo, tmp string) error {
	var last error
	for i := 0; i < 3; i++ {
		if i > 0 {
			time.Sleep(time.Duration(i*5) * time.Second)
		}
		last = downloadOnce(rel, tmp, fmt.Sprintf("?v=%s&r=%d", rel.Version, time.Now().UnixNano()))
		if last == nil {
			return nil
		}
	}
	return last
}

func downloadOnce(rel *relInfo, tmp, q string) error {
	c := &http.Client{Timeout: 10 * time.Minute}
	req, err := http.NewRequest("GET", updateBase+"RemoteDesk.exe"+q, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Cache-Control", "no-cache")
	req.Header.Set("Pragma", "no-cache")
	res, err := c.Do(req)
	if err != nil {
		return fmt.Errorf("ดาวน์โหลดไม่สำเร็จ: %v", err)
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return fmt.Errorf("ดาวน์โหลดไม่สำเร็จ (%d)", res.StatusCode)
	}
	f, err := os.Create(tmp)
	if err != nil {
		return fmt.Errorf("เขียนไฟล์ไม่ได้: %v", err)
	}
	h := sha256.New()
	n, err := io.Copy(io.MultiWriter(f, h), io.LimitReader(res.Body, rel.Size+1))
	f.Close()
	if err != nil || n != rel.Size || hex.EncodeToString(h.Sum(nil)) != rel.SHA256 {
		os.Remove(tmp)
		return fmt.Errorf("ไฟล์ที่ดาวน์โหลดไม่ตรงกับที่ประกาศไว้ (ขนาด/SHA-256) — ยกเลิกการอัปเดต")
	}
	return nil
}

// ลบไฟล์เก่าที่เหลือจากการอัปเดตรอบก่อน
func cleanupOldExe() {
	if exe, err := os.Executable(); err == nil {
		os.Remove(exe + ".old")
		os.Remove(exe + ".new")
	}
}

// อัปเดตเองบนเครื่องผู้ดูแล: เช็กตอนเปิดโปรแกรมและทุก 1 ชม. ถ้ามีเวอร์ชันใหม่ก็ติดตั้งแล้วเปิดตัวใหม่ให้
// ปิดได้ด้วยไฟล์ noautoupdate ข้างไฟล์ตั้งค่า
func autoUpdateLoop() {
	if runtime.GOOS != "windows" {
		return
	}
	for {
		time.Sleep(20 * time.Second)
		if _, err := os.Stat(filepath.Join(filepath.Dir(cfgPath()), "noautoupdate")); err == nil {
			return
		}
		if rel, err := fetchRelease(); err == nil && newer(rel.Version, appVersion) {
			if applyUpdate(rel) == nil {
				log.Println("RemoteDesk: อัปเดตเป็น", rel.Version, "แล้ว กำลังเปิดตัวใหม่")
				time.Sleep(800 * time.Millisecond)
				os.Exit(0)
			}
		}
		time.Sleep(10 * time.Minute)
	}
}
