package main

// ฝั่งเครื่องลูกค้า (Windows)
//   --help   หน้าต่าง "แจ้งปัญหาคอม" ในเซสชันผู้ใช้: ปุ่มแก้เอง + ส่งเรื่องถึงช่าง (ภาพหน้าจอแนบเมื่อผู้ใช้เลือกเอง)
//   --outbox งานเบื้องหลัง (SYSTEM ทุก 1 นาที): อ่านคำขอจากโฟลเดอร์ outbox แล้ว
//            - ปุ่มแก้เอง: ทำเฉพาะชุดคำสั่งที่กำหนดไว้ในโปรแกรม (ไม่รันอะไรที่ส่งมาจากภายนอก)
//            - แจ้งปัญหา: เก็บข้อมูลวินิจฉัย แล้วส่งให้เครื่องผู้ดูแลผ่าน Taildrop
// ช่องทางเป็นขาออกอย่างเดียว เครื่องผู้ดูแลสั่งอะไรเครื่องนี้ไม่ได้

import (
	"bytes"
	"crypto/rand"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"html"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"
	"unicode/utf16"
)

const (
	progDir  = `C:\Program Files\RemoteDesk`
	agentExe = progDir + `\RemoteDesk.exe`
)

func psEncode(script string) string {
	u := utf16.Encode([]rune(script))
	b := make([]byte, len(u)*2)
	for i, v := range u {
		binary.LittleEndian.PutUint16(b[i*2:], v)
	}
	return base64.StdEncoding.EncodeToString(b)
}

func ps(timeout time.Duration, script string) (string, error) {
	out, err := run(timeout, "powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand",
		psEncode("[Console]::OutputEncoding=[Text.Encoding]::UTF8\n$ProgressPreference='SilentlyContinue'\n"+script))
	return psClean(out), err
}

// psStr แปลงข้อความ (เช่นภาษาไทย) เป็นนิพจน์ PowerShell แบบ ASCII ล้วน: -join [char[]](0x0E41,…)
func psStr(s string) string {
	var b strings.Builder
	b.WriteString("(-join [char[]](")
	for i, r := range []rune(s) {
		if i > 0 {
			b.WriteString(",")
		}
		fmt.Fprintf(&b, "0x%04X", r)
	}
	b.WriteString("))")
	return b.String()
}

var reqIDRe = regexp.MustCompile(`^[a-z0-9]{8,32}$`)

var clixmlErrRe = regexp.MustCompile(`(?s)<S S="Error">(.*?)</S>`)

// psClean ตัดข้อความ CLIXML ที่ PowerShell พ่นออกมา ให้เหลือแต่ข้อความ error ที่คนอ่านได้ (ไม่เกิน 200 ตัว)
func psClean(out string) string {
	i := strings.Index(out, "#< CLIXML")
	if i < 0 {
		return out
	}
	var parts []string
	for _, m := range clixmlErrRe.FindAllStringSubmatch(out[i:], -1) {
		t := strings.TrimSpace(html.UnescapeString(strings.NewReplacer("_x000D_", "", "_x000A_", " ").Replace(m[1])))
		if t != "" && !strings.HasPrefix(t, "+") && !strings.HasPrefix(t, "~") && !strings.HasPrefix(t, "At line") {
			parts = append(parts, t)
		}
	}
	msg := strings.TrimSpace(out[:i] + " " + strings.Join(parts, " "))
	if r := []rune(msg); len(r) > 200 {
		msg = string(r[:200]) + "…"
	}
	return msg
}

func newReqID() string {
	b := make([]byte, 8)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// ---------- ติดตั้ง (ตัวติดตั้งเรียก ด้วยสิทธิ์ผู้ดูแล) ----------

// removeHelpAgent ลบไอคอน "แจ้งปัญหาคอม" + งานเบื้องหลัง ที่ตัวติดตั้งรุ่นก่อนเคยวางไว้ (เงียบ ๆ ไม่สำเร็จก็ไม่เป็นไร)
func removeHelpAgent() {
	if runtime.GOOS != "windows" {
		return
	}
	ps(60*time.Second, fmt.Sprintf(`$ErrorActionPreference='SilentlyContinue'
$name = %s
foreach ($d in @("$env:PUBLIC\Desktop", "$env:ProgramData\Microsoft\Windows\Start Menu\Programs")) {
  Remove-Item -LiteralPath (Join-Path $d ($name + '.lnk')) -Force
  Remove-Item -LiteralPath (Join-Path $d 'RemoteDesk-Help.lnk') -Force
}
Unregister-ScheduledTask -TaskName 'RemoteDesk Agent' -Confirm:$false
Unregister-ScheduledTask -TaskName 'RemoteDesk Agent Service' -Confirm:$false
Remove-NetFirewallRule -DisplayName 'RemoteDesk Agent'
'ok'`, psStr("แจ้งปัญหาคอม")))
	os.RemoveAll(progDir)
	os.Remove(filepath.Join(invDir, "agent.json"))
}

// stepAgentSvc วางตัวโปรแกรมไว้ใน Program Files แล้วตั้ง "ตัวรับคำสั่ง" ประจำการบนเครื่องลูก
// (ฟังพอร์ต 47804 รับสคริปต์จากเครื่องผู้ดูแล + อัปเดตตัวเองทุก 1 นาที)
func stepAgentSvc(admin string) {
	if runtime.GOOS != "windows" {
		ss.set("agent", "skip", "ใช้ได้เฉพาะ Windows")
		return
	}
	if !adminIPRe.MatchString(admin) {
		ss.set("agent", "warn", "ไฟล์ติดตั้งรุ่นเก่า — สร้างไฟล์ติดตั้งใหม่")
		return
	}
	ss.progress(-1, "กำลังติดตั้ง…", "agent")
	// 1) วางตัวโปรแกรม (ตัด key/รหัสที่ต่อท้ายไฟล์ติดตั้งออก) ไว้ใน Program Files
	self, err := os.Executable()
	if err != nil {
		ss.set("agent", "warn", err.Error())
		return
	}
	b, err := os.ReadFile(self)
	if err != nil {
		ss.set("agent", "warn", err.Error())
		return
	}
	if i := bytes.LastIndex(b, []byte(ovStart)); i >= 0 {
		b = b[:i]
	}
	os.MkdirAll(progDir, 0o755)
	os.Rename(agentExe, agentExe+".old")
	if err := os.WriteFile(agentExe, b, 0o755); err != nil {
		os.Rename(agentExe+".old", agentExe)
		ss.set("agent", "warn", err.Error())
		return
	}
	os.Remove(agentExe + ".old")
	// 2) บอกว่าเครื่องผู้ดูแลอยู่ที่ไหน
	cfgB, _ := json.Marshal(map[string]string{"admin": admin})
	os.WriteFile(filepath.Join(invDir, "agent.json"), cfgB, 0o644)
	// 3) งานตั้งเวลา: ตัวรับคำสั่งประจำการ (พอร์ต 47804 เฉพาะวง VPN) + ตัวสำรองทุก 1 นาที
	script := fmt.Sprintf(`$ErrorActionPreference='Stop'
$warn = @()
$a = New-ScheduledTaskAction -Execute '%s' -Argument '--outbox'
$t = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$p = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'RemoteDesk Agent' -Action $a -Trigger $t -Settings $s -Principal $p -Force | Out-Null
try {
  Remove-NetFirewallRule -DisplayName 'RemoteDesk Agent' -ErrorAction SilentlyContinue
  New-NetFirewallRule -DisplayName 'RemoteDesk Agent' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 47804 -RemoteAddress 100.64.0.0/10 -Profile Any | Out-Null
} catch { $warn += "firewall: $($_.Exception.Message)" }
$a2 = New-ScheduledTaskAction -Execute '%s' -Argument '--agent'
$t2 = New-ScheduledTaskTrigger -AtStartup
$s2 = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName 'RemoteDesk Agent Service' -Action $a2 -Trigger $t2 -Settings $s2 -Principal $p -Force | Out-Null
Start-ScheduledTask -TaskName 'RemoteDesk Agent Service' -ErrorAction SilentlyContinue
if ($warn.Count) { 'warn: ' + ($warn -join '; ') } else { 'ok' }`, agentExe, agentExe)
	out, err := ps(90*time.Second, script)
	out = strings.TrimSpace(out)
	if err != nil {
		ss.set("agent", "warn", "ตั้งตัวรับคำสั่งไม่ได้ — ลองติดตั้งซ้ำ ("+out+")")
		return
	}
	if strings.Contains(out, "warn:") {
		ss.set("agent", "warn", "ตั้งตัวรับคำสั่งแล้ว แต่เปิดพอร์ตไม่ได้ — ยิงสคริปต์อาจไม่ถึง")
		return
	}
	ss.set("agent", "ok", "พร้อมรับคำสั่งและอัปเดตเอง")
}

// agentMain งานรอบเดียว: อัปเดตตัวเอง แล้วรันงานสคริปต์ที่ค้างอยู่
func agentMain() {
	if runtime.GOOS != "windows" {
		return
	}
	agentSelfUpdate()
	agentRunJobs()
}

// ---------- งานเบื้องหลัง (SYSTEM) ----------

func agentAdmin() string {
	var c struct{ Admin string }
	b, _ := os.ReadFile(filepath.Join(invDir, "agent.json"))
	json.Unmarshal(b, &c)
	if adminIPRe.MatchString(c.Admin) {
		return c.Admin
	}
	return ""
}

func agentSelfUpdate() {
	agentCleanOld()
	if _, err := os.Stat(filepath.Join(invDir, "noautoupdate")); err == nil {
		return // งานนี้สั่งปิดอัปเดตอัตโนมัติไว้
	}
	verFile := filepath.Join(invDir, "agent-ver")
	if b, _ := os.ReadFile(verFile); strings.TrimSpace(string(b)) != appVersion {
		var c struct{ Admin string }
		ab, _ := os.ReadFile(filepath.Join(invDir, "agent.json"))
		json.Unmarshal(ab, &c)
		if c.Admin != "" {
			stepInventory(c.Admin)
		}
		os.WriteFile(verFile, []byte(appVersion), 0o644)
	}
	stamp := filepath.Join(invDir, "update-check")
	if st, err := os.Stat(stamp); err == nil && time.Since(st.ModTime()) < time.Hour {
		return
	}
	os.WriteFile(stamp, []byte(time.Now().Format(time.RFC3339)), 0o644)
	if err := agentApplyUpdate(); err != nil {
		// บันทึกไว้ให้เครื่องผู้ดูแลเห็นว่าอัปเดตไม่ผ่านเพราะอะไร
		os.WriteFile(filepath.Join(invDir, "update-error"), []byte(err.Error()), 0o644)
		return
	}
	os.Remove(filepath.Join(invDir, "update-error"))
}

// ลบไฟล์สำรองเก่าที่ไม่ได้ถูกล็อกแล้ว (ปล่อยตัวที่ยังล็อกไว้ ไม่ให้บล็อกการอัปเดตรอบหน้า)
func agentCleanOld() {
	es, _ := os.ReadDir(progDir)
	for _, e := range es {
		n := e.Name()
		if strings.HasPrefix(n, "RemoteDesk.old.") || n == "RemoteDesk.exe.old" || strings.HasPrefix(n, "RemoteDesk.new.") {
			os.Remove(filepath.Join(progDir, n))
		}
	}
}

func agentApplyUpdate() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	if !strings.EqualFold(filepath.Clean(exe), agentExe) {
		return fmt.Errorf("ไม่ได้รันจาก %s", agentExe)
	}
	rel, err := fetchRelease()
	if err != nil {
		return fmt.Errorf("อ่าน version.json ไม่ได้: %v", err)
	}
	if !newer(rel.Version, appVersion) {
		return nil
	}
	tmp := filepath.Join(progDir, fmt.Sprintf("RemoteDesk.new.%d", time.Now().UnixNano()))
	if err := downloadVerified(rel, tmp); err != nil {
		return err
	}
	// ชื่อไฟล์สำรองไม่ซ้ำ: ถ้าไฟล์เก่ายังถูกล็อกอยู่ รอบนี้ก็ยังอัปเดตได้
	old := filepath.Join(progDir, fmt.Sprintf("RemoteDesk.old.%d", time.Now().UnixNano()))
	if err := os.Rename(agentExe, old); err != nil {
		os.Remove(tmp)
		return fmt.Errorf("สลับไฟล์ไม่ได้: %v", err)
	}
	if err := os.Rename(tmp, agentExe); err != nil {
		os.Rename(old, agentExe)
		os.Remove(tmp)
		return fmt.Errorf("วางไฟล์ใหม่ไม่ได้: %v", err)
	}
	run(30*time.Second, "schtasks", "/end", "/tn", "RemoteDesk Agent Service")
	run(30*time.Second, "schtasks", "/run", "/tn", "RemoteDesk Agent Service")
	return nil
}
