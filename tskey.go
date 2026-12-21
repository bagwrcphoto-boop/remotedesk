package main

// สร้างกุญแจ Tailscale ใหม่ทุกครั้งที่สร้างตัวติดตั้ง ผ่าน OAuth client (สิทธิ์ auth_keys + tag:remotedesk)
// → ไม่ต้องคอยต่ออายุกุญแจเอง · เครื่องลูกที่เข้าด้วยกุญแจนี้ติด tag และไม่หมดอายุ 180 วัน

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

const tsTag = "tag:remotedesk"
const tsKeyLife = 90 * 24 * time.Hour // ยาวสุดที่ Tailscale ให้

var tsAPI = "https://api.tailscale.com" // เปลี่ยนได้ตอนทดสอบ

func init() {
	if v := os.Getenv("REMOTEDESK_TSAPI"); v != "" {
		tsAPI = v
	}
}

func tsOAuthSet() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.TsOID != "" && cfg.TsOSecret != ""
}

func tsHTTP() *http.Client { return &http.Client{Timeout: 20 * time.Second} }

func tsToken(id, secret string) (string, error) {
	res, err := tsHTTP().PostForm(tsAPI+"/api/v2/oauth/token", url.Values{"client_id": {id}, "client_secret": {secret}, "grant_type": {"client_credentials"}})
	if err != nil {
		return "", fmt.Errorf("ต่อ Tailscale ไม่ได้: %v", err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(res.Body, 1<<16))
	var t struct {
		AccessToken string `json:"access_token"`
		Message     string `json:"message"`
		Error       string `json:"error"`
	}
	json.Unmarshal(b, &t)
	if res.StatusCode != 200 || t.AccessToken == "" {
		if res.StatusCode == 401 || t.Error == "invalid_client" {
			return "", fmt.Errorf("Client ID หรือ Secret ไม่ถูกต้อง")
		}
		return "", fmt.Errorf("ขอสิทธิ์จาก Tailscale ไม่สำเร็จ (HTTP %d) %s", res.StatusCode, t.Message+t.Error)
	}
	return t.AccessToken, nil
}

// tsMintKey สร้าง auth key ใช้ซ้ำได้ อนุมัติล่วงหน้า ติด tag:remotedesk อายุ 90 วัน
func tsMintKey() (string, time.Time, error) { return tsMintKeyOpt(true, tsKeyLife) }

// tsMintKeyOpt: reusable=false = ใช้ได้เครื่องเดียว (ใช้กับรหัสจับคู่)
func tsMintKeyOpt(reusable bool, life time.Duration) (string, time.Time, error) {
	k, _, exp, err := tsMintKeyFull(reusable, life)
	return k, exp, err
}

// tsMintKeyFull: เหมือน tsMintKeyOpt แต่คืน id ของกุญแจด้วย (ไว้เพิกถอนทีหลัง)
func tsMintKeyFull(reusable bool, life time.Duration) (string, string, time.Time, error) {
	cfgMu.Lock()
	id, sec := cfg.TsOID, cfg.TsOSecret
	cfgMu.Unlock()
	if id == "" || sec == "" {
		return "", "", time.Time{}, fmt.Errorf("ยังไม่ได้ใส่ OAuth client")
	}
	tok, err := tsToken(id, sec)
	if err != nil {
		return "", "", time.Time{}, err
	}
	body := map[string]any{
		"capabilities": map[string]any{"devices": map[string]any{"create": map[string]any{
			"reusable": reusable, "ephemeral": false, "preauthorized": true, "tags": []string{tsTag}}}},
		"expirySeconds": int(life.Seconds()),
		"description":   "RemoteDesk installer",
	}
	bb, _ := json.Marshal(body)
	req, _ := http.NewRequest("POST", tsAPI+"/api/v2/tailnet/-/keys", strings.NewReader(string(bb)))
	req.Header.Set("Authorization", "Bearer "+tok)
	req.Header.Set("Content-Type", "application/json")
	res, err := tsHTTP().Do(req)
	if err != nil {
		return "", "", time.Time{}, fmt.Errorf("ต่อ Tailscale ไม่ได้: %v", err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(res.Body, 1<<16))
	var k struct {
		ID      string    `json:"id"`
		Key     string    `json:"key"`
		Expires time.Time `json:"expires"`
		Message string    `json:"message"`
	}
	json.Unmarshal(b, &k)
	if res.StatusCode != 200 || !authKeyRe.MatchString(k.Key) {
		m := k.Message
		if strings.Contains(strings.ToLower(m), "tag") {
			m += " · เช็กว่า OAuth client เลือก " + tsTag + " และมี " + tsTag + " ใน tagOwners แล้ว"
		}
		if res.StatusCode == 403 {
			m += " · OAuth client ต้องมีสิทธิ์ Auth Keys: Write"
		}
		return "", "", time.Time{}, fmt.Errorf("สร้างกุญแจไม่สำเร็จ (HTTP %d) %s", res.StatusCode, m)
	}
	if k.Expires.IsZero() {
		k.Expires = time.Now().Add(tsKeyLife)
	}
	return k.Key, k.ID, k.Expires, nil
}

// installKey: กุญแจสำหรับตัวติดตั้ง — ใช้ OAuth สร้างใหม่ถ้าตั้งไว้ ไม่งั้นใช้กุญแจที่ใส่เอง
func installKey(manual string) (key string, exp time.Time, minted bool, err error) {
	if tsOAuthSet() {
		key, exp, err = tsMintKey()
		return key, exp, true, err
	}
	return manual, time.Time{}, false, nil
}

// tsDeleteKey: เพิกถอนกุญแจทันที — เครื่องที่ลงไปแล้วไม่กระทบ ลงใหม่ไม่ได้
func tsDeleteKey(id string) error {
	if id == "" {
		return fmt.Errorf("ไม่มี id ของกุญแจ (ไฟล์นี้สร้างจากรุ่นก่อน)")
	}
	cfgMu.Lock()
	cid, sec := cfg.TsOID, cfg.TsOSecret
	cfgMu.Unlock()
	tok, err := tsToken(cid, sec)
	if err != nil {
		return err
	}
	req, _ := http.NewRequest("DELETE", tsAPI+"/api/v2/tailnet/-/keys/"+url.PathEscape(id), nil)
	req.Header.Set("Authorization", "Bearer "+tok)
	res, err := tsHTTP().Do(req)
	if err != nil {
		return fmt.Errorf("ต่อ Tailscale ไม่ได้: %v", err)
	}
	defer res.Body.Close()
	io.Copy(io.Discard, io.LimitReader(res.Body, 1<<16))
	if res.StatusCode != 200 && res.StatusCode != 204 && res.StatusCode != 404 {
		return fmt.Errorf("เพิกถอนกุญแจไม่สำเร็จ (HTTP %d)", res.StatusCode)
	}
	return nil
}
