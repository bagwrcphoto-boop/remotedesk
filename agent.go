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
	"embed"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"html"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"
	"unicode/utf16"
)

const (
	progDir   = `C:\Program Files\RemoteDesk`
	agentExe  = progDir + `\RemoteDesk.exe`
	outboxDir = invDir + `\outbox`
	queueDir  = invDir + `\queue`
	helpName  = "แจ้งปัญหาคอม"
)

var reqIDRe = regexp.MustCompile(`^[a-z0-9]{8,32}$`)

// ชุดปุ่มแก้เอง: ชื่อ → คำสั่ง PowerShell ที่เขียนไว้ตายตัวในโปรแกรม
var fixActions = map[string]struct{ Title, Script string }{
	"printer": {"ปริ้นเตอร์ค้าง", `Stop-Service Spooler -Force; Start-Sleep 2; Get-ChildItem "$env:SystemRoot\System32\spool\PRINTERS" -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue; Start-Service Spooler; 'ล้างคิวปริ้นและเริ่มบริการปริ้นใหม่แล้ว'`},
	"network": {"เน็ตไม่ได้", `ipconfig /flushdns | Out-Null; ipconfig /release | Out-Null; ipconfig /renew | Out-Null; if (Test-Connection 1.1.1.1 -Count 1 -Quiet) { 'รีเซ็ตแล้ว ออกเน็ตได้' } else { 'รีเซ็ตแล้ว แต่ยังออกเน็ตไม่ได้ (ลองเช็กสาย/Wi-Fi/เราเตอร์)' }`},
	"cleanup": {"เครื่องช้า / ดิสก์เต็ม", `$b=(Get-PSDrive C).Free; $old=(Get-Date).AddDays(-2); $p=@("$env:SystemRoot\Temp") + (Get-ChildItem C:\Users -Directory -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.FullName 'AppData\Local\Temp' }); foreach($d in $p){ Get-ChildItem $d -Recurse -Force -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt $old } | Remove-Item -Force -ErrorAction SilentlyContinue }; $f=[math]::Round(((Get-PSDrive C).Free-$b)/1MB); "ล้างไฟล์ชั่วคราวแล้ว ได้พื้นที่คืน $f MB"`},
	"audio":   {"เสียงไม่ออก", `Restart-Service AudioEndpointBuilder -Force; Restart-Service Audiosrv -Force; 'เริ่มบริการเสียงใหม่แล้ว'`},
}

// ---------- ตัวช่วย PowerShell ----------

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
'ok'`, psStr(helpName)))
	os.RemoveAll(progDir)
	os.RemoveAll(outboxDir)
	os.RemoveAll(queueDir)
	os.Remove(filepath.Join(invDir, "agent.json"))
}

func stepHelpAgent(admin string) {
	if runtime.GOOS != "windows" {
		ss.set("help", "skip", "ใช้ได้เฉพาะ Windows")
		return
	}
	if !adminIPRe.MatchString(admin) {
		ss.set("help", "warn", "ไฟล์ติดตั้งรุ่นเก่า — สร้างไฟล์ติดตั้งใหม่")
		return
	}
	ss.progress(-1, "กำลังติดตั้ง…", "help")
	// 1) วางตัวโปรแกรม (ตัด key/รหัสที่ต่อท้ายไฟล์ติดตั้งออก) ไว้ใน Program Files
	self, err := os.Executable()
	if err != nil {
		ss.set("help", "warn", err.Error())
		return
	}
	b, err := os.ReadFile(self)
	if err != nil {
		ss.set("help", "warn", err.Error())
		return
	}
	if i := bytes.LastIndex(b, []byte(ovStart)); i >= 0 {
		b = b[:i]
	}
	os.MkdirAll(progDir, 0o755)
	tmp := agentExe + ".new"
	if err := os.WriteFile(tmp, b, 0o755); err != nil {
		ss.set("help", "warn", "วางโปรแกรมไม่ได้: "+err.Error())
		return
	}
	os.Remove(agentExe + ".old")
	os.Rename(agentExe, agentExe+".old")
	if err := os.Rename(tmp, agentExe); err != nil {
		ss.set("help", "warn", "วางโปรแกรมไม่ได้: "+err.Error())
		return
	}
	os.Remove(agentExe + ".old")
	// 2) ค่าตั้ง + โฟลเดอร์: outbox ผู้ใช้เขียนได้ (ส่งคำขอ) · queue เฉพาะ SYSTEM
	cfgB, _ := json.Marshal(map[string]string{"admin": admin})
	os.WriteFile(filepath.Join(invDir, "agent.json"), cfgB, 0o644)
	os.MkdirAll(outboxDir, 0o755)
	os.MkdirAll(queueDir, 0o755)
	run(20*time.Second, "icacls", outboxDir, "/grant", "*S-1-5-32-545:(OI)(CI)M")
	// 3) ไอคอน "แจ้งปัญหาคอม" บนหน้าจอและเมนู Start ของทุกผู้ใช้ + งานเบื้องหลังทุก 1 นาที
	// ชื่อไอคอนภาษาไทยส่งเป็นรหัสตัวอักษร (สคริปต์เป็น ASCII ล้วน) · WScript บันทึกชื่อไทยไม่ได้บนเครื่องที่ภาษาระบบไม่ใช่ไทย
	// จึงบันทึกเป็นชื่ออังกฤษก่อนแล้วค่อยเปลี่ยนชื่อ · ไอคอนพลาดก็ยังตั้งงานเบื้องหลังต่อ
	script := fmt.Sprintf(`$ErrorActionPreference='Stop'
$name = %s
$warn = @()
$sh = New-Object -ComObject WScript.Shell
foreach ($d in @("$env:PUBLIC\Desktop", "$env:ProgramData\Microsoft\Windows\Start Menu\Programs")) {
  try {
    $tmp = Join-Path $d 'RemoteDesk-Help.lnk'; $dst = Join-Path $d ($name + '.lnk')
    $l = $sh.CreateShortcut($tmp)
    $l.TargetPath = '%s'; $l.Arguments = '--help'; $l.IconLocation = '%s,0'; $l.Description = 'RemoteDesk Help'
    $l.Save()
    if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Force }
    Rename-Item -LiteralPath $tmp -NewName ($name + '.lnk') -ErrorAction SilentlyContinue
  } catch { $warn += "shortcut: $($_.Exception.Message)" }
}
$a = New-ScheduledTaskAction -Execute '%s' -Argument '--outbox'
$t = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$p = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'RemoteDesk Agent' -Action $a -Trigger $t -Settings $s -Principal $p -Force | Out-Null
# ตัวรับคำสั่งประจำการ: เปิดพอร์ต 47804 เฉพาะวง VPN (100.64.0.0/10) แล้วรันตลอดตั้งแต่บูต
try {
  Remove-NetFirewallRule -DisplayName 'RemoteDesk Agent' -ErrorAction SilentlyContinue
  New-NetFirewallRule -DisplayName 'RemoteDesk Agent' -Direction Inbound -Action Allow -Protocol TCP -LocalPort 47804 -RemoteAddress 100.64.0.0/10 -Profile Any | Out-Null
} catch { $warn += "firewall: $($_.Exception.Message)" }
$a2 = New-ScheduledTaskAction -Execute '%s' -Argument '--agent'
$t2 = New-ScheduledTaskTrigger -AtStartup
$s2 = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName 'RemoteDesk Agent Service' -Action $a2 -Trigger $t2 -Settings $s2 -Principal $p -Force | Out-Null
Start-ScheduledTask -TaskName 'RemoteDesk Agent Service' -ErrorAction SilentlyContinue
if ($warn.Count) { 'warn: ' + ($warn -join '; ') } else { 'ok' }`, psStr(helpName), agentExe, agentExe, agentExe, agentExe)
	out, err := ps(90*time.Second, script)
	out = strings.TrimSpace(out)
	if err != nil {
		ss.set("help", "warn", "ตั้งงานเบื้องหลังไม่ได้ — ลองติดตั้งซ้ำ ("+out+")")
		return
	}
	if strings.Contains(out, "warn:") {
		ss.set("help", "warn", "ตั้งงานเบื้องหลังแล้ว แต่สร้างไอคอนบนหน้าจอไม่ได้ — ลูกค้าเปิดได้จากเมนู Start")
		return
	}
	ss.set("help", "ok", "มีไอคอน “"+helpName+"” บนหน้าจอแล้ว")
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

func writeRes(id string, v map[string]any) {
	b, _ := json.Marshal(v)
	os.WriteFile(filepath.Join(outboxDir, "res-"+id+".json"), b, 0o644)
}

func queueTicket(id string, t map[string]any) {
	host, _ := os.Hostname()
	t["v"], t["id"], t["host"], t["at"] = 1, id, host, time.Now().Format(time.RFC3339)
	if out, err := ts(10*time.Second, "ip", "-4"); err == nil {
		t["tsip"] = strings.TrimSpace(strings.SplitN(out, "\n", 2)[0])
	}
	b, _ := json.Marshal(t)
	os.WriteFile(filepath.Join(queueDir, "rdticket-"+host+"-"+id+".json"), b, 0o600)
}

const diagScript = `$ErrorActionPreference='SilentlyContinue'
$os=Get-CimInstance Win32_OperatingSystem; $cs=Get-CimInstance Win32_ComputerSystem
$d=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$ev=@(Get-WinEvent -FilterHashtable @{LogName='Application','System';Level=1,2;StartTime=(Get-Date).AddHours(-24)} -MaxEvents 12 | ForEach-Object { [ordered]@{at=$_.TimeCreated.ToString('o');src=$_.ProviderName;id=$_.Id;msg=(($_.Message -replace '\s+',' ').Substring(0,[math]::Min(220,($_.Message -replace '\s+',' ').Length)))} })
$crash=@(Get-WinEvent -FilterHashtable @{LogName='Application';Id=1000;StartTime=(Get-Date).AddHours(-1)}).Count
$dp=(Get-CimInstance Win32_Printer -Filter 'Default=True' | Select-Object -First 1)
$pr=@(Get-Printer | ForEach-Object { $st="$($_.PrinterStatus)"; if ($dp -and $dp.Name -eq $_.Name -and $dp.WorkOffline) { $st='Offline' }; [ordered]@{name=$_.Name;status=$st;jobs=@(Get-PrintJob -PrinterName $_.Name).Count;def=($dp -and $dp.Name -eq $_.Name)} })
$bad=@(Get-CimInstance Win32_PnPEntity | Where-Object { $_.ConfigManagerErrorCode -ne 0 -and $_.Name } | Select-Object -First 8 | ForEach-Object { [ordered]@{name=$_.Name;cls="$($_.PNPClass)";err=[int]$_.ConfigManagerErrorCode} })
$wl=netsh wlan show interfaces; $ssid=(($wl | Where-Object { $_ -match '^\s*SSID\s*:' } | Select-Object -First 1) -replace '^\s*SSID\s*:\s*','').Trim(); $sig=0; foreach ($l in $wl) { if ($l -match '\s(\d{1,3})%\s*$') { $sig=[int]$matches[1]; break } }
[ordered]@{
 user=$cs.UserName; ramUsedGB=[math]::Round(($os.TotalVisibleMemorySize-$os.FreePhysicalMemory)/1MB,1); ramGB=[math]::Round($os.TotalVisibleMemorySize/1MB,1)
 diskFreeGB=[math]::Round($d.FreeSpace/1GB); diskGB=[math]::Round($d.Size/1GB); uptimeH=[math]::Round(((Get-Date)-$os.LastBootUpTime).TotalHours)
 net=[bool](Test-Connection 1.1.1.1 -Count 1 -Quiet); dns=[bool](Resolve-DnsName www.google.com -QuickTimeout -ErrorAction SilentlyContinue)
 crashes1h=$crash; errors=$ev; printers=$pr; badDevs=$bad; ssid=$ssid; signal=$sig
} | ConvertTo-Json -Depth 4 -Compress`

func agentMain() {
	if runtime.GOOS != "windows" {
		return
	}
	agentSelfUpdate()
	agentRunJobs()
	admin := agentAdmin()
	es, _ := os.ReadDir(outboxDir)
	for _, e := range es {
		n := e.Name()
		if e.IsDir() || !strings.HasPrefix(n, "req-") || !strings.HasSuffix(n, ".json") {
			continue
		}
		id := strings.TrimSuffix(strings.TrimPrefix(n, "req-"), ".json")
		p := filepath.Join(outboxDir, n)
		if !reqIDRe.MatchString(id) {
			os.Remove(p)
			continue
		}
		st, err := os.Stat(p)
		if err != nil || st.Size() > 64<<10 {
			os.Remove(p)
			continue
		}
		var req struct {
			Type, Action, Text string
			Shot               bool
		}
		b, _ := os.ReadFile(p)
		os.Remove(p)
		if json.Unmarshal(b, &req) != nil {
			continue
		}
		switch req.Type {
		case "fix":
			a, ok := fixActions[req.Action]
			if !ok {
				continue
			}
			out, err := ps(3*time.Minute, a.Script)
			msg := strings.TrimSpace(out)
			if i := strings.LastIndex(msg, "\n"); i >= 0 {
				msg = strings.TrimSpace(msg[i+1:])
			}
			writeRes(id, map[string]any{"done": true, "ok": err == nil, "msg": msg})
			queueTicket(id, map[string]any{"kind": "fix", "action": req.Action, "title": a.Title, "ok": err == nil, "msg": msg})
		case "help":
			text := []rune(strings.TrimSpace(req.Text))
			if len(text) > 2000 {
				text = text[:2000]
			}
			t := map[string]any{"kind": "help", "text": string(text)}
			if out, err := ps(2*time.Minute, diagScript); err == nil {
				var d map[string]any
				if i := strings.Index(out, "{"); i >= 0 && json.Unmarshal([]byte(out[i:]), &d) == nil {
					t["diag"] = d
				}
			}
			sp := filepath.Join(outboxDir, "shot-"+id+".png")
			if req.Shot {
				if sb, err := os.ReadFile(sp); err == nil && len(sb) < 3<<20 && bytes.HasPrefix(sb, []byte("\x89PNG")) {
					t["shot"] = base64.StdEncoding.EncodeToString(sb)
				}
			}
			os.Remove(sp)
			queueTicket(id, t)
			writeRes(id, map[string]any{"queued": true})
			// อัปเดตข้อมูลอุปกรณ์ทั้งชุดทันที (ไม่ต้องรอรอบ 30 นาที)
			run(20*time.Second, "schtasks", "/run", "/tn", "RemoteDesk Inventory")
		}
	}
	// ส่งทุกอย่างที่ค้างในคิว (เครื่องผู้ดูแลปิดอยู่ก็รอส่งรอบหน้า)
	if admin == "" {
		return
	}
	qs, _ := os.ReadDir(queueDir)
	for _, q := range qs {
		if q.IsDir() || !strings.HasPrefix(q.Name(), "rdticket-") {
			continue
		}
		p := filepath.Join(queueDir, q.Name())
		if _, err := ts(2*time.Minute, "file", "cp", p, admin+":"); err == nil {
			os.Remove(p)
			id := q.Name()[strings.LastIndex(q.Name(), "-")+1:]
			id = strings.TrimSuffix(id, ".json")
			if reqIDRe.MatchString(id) {
				writeRes(id, map[string]any{"queued": true, "sent": true})
			}
		}
	}
	// ล้างผลลัพธ์เก่าเกิน 1 วัน
	rs, _ := os.ReadDir(outboxDir)
	for _, r := range rs {
		if info, err := r.Info(); err == nil && time.Since(info.ModTime()) > 24*time.Hour {
			os.Remove(filepath.Join(outboxDir, r.Name()))
		}
	}
}

// ---------- อัปเดตตัวเองบนเครื่องลูก ----------
// เครื่องลูกดึงเวอร์ชันใหม่จาก GitHub เอง (ขาออกอย่างเดียว ตรวจ SHA-256) — เครื่องผู้ดูแลสั่งอะไรไม่ได้
// เช็กทุก 6 ชม. · หลังสลับไฟล์ รอบถัดไป (1 นาที) ตัวใหม่จะเขียนสคริปต์เก็บข้อมูลใหม่ให้เอง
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

// ---------- หน้าต่าง "แจ้งปัญหาคอม" (เซสชันผู้ใช้) ----------

//go:embed web/help.html
var helpFS embed.FS

const shotScript = `Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$r=[System.Windows.Forms.SystemInformation]::VirtualScreen
$bm=New-Object System.Drawing.Bitmap $r.Width,$r.Height
$g=[System.Drawing.Graphics]::FromImage($bm); $g.CopyFromScreen($r.Left,$r.Top,0,0,$bm.Size)
$w=[math]::Min(1600,$r.Width); $h=[int]($r.Height*$w/$r.Width)
$sm=New-Object System.Drawing.Bitmap $bm,$w,$h
$sm.Save($env:RD_SHOT,[System.Drawing.Imaging.ImageFormat]::Png)`

func helperMain() {
	id := newReqID()
	// ถ่ายภาพหน้าจอตอนผู้ใช้กดไอคอน (ก่อนหน้าต่างนี้ขึ้นมาบัง) — จะส่งก็ต่อเมื่อผู้ใช้เลือกแนบเอง
	shot := filepath.Join(os.TempDir(), "rd-shot-"+id+".png")
	if runtime.GOOS == "windows" {
		os.Setenv("RD_SHOT", shot)
		ps(20*time.Second, shotScript)
	}
	defer os.Remove(shot)
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return
	}
	tok := randHex(16)
	host, _ := os.Hostname()
	ok := func(r *http.Request) bool { return r.Header.Get("X-Token") == tok }
	last := time.Now()
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		b, _ := fs.ReadFile(helpFS, "web/help.html")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write(b)
	})
	mux.HandleFunc("/h/info", func(w http.ResponseWriter, r *http.Request) {
		if !ok(r) {
			http.Error(w, "forbidden", 403)
			return
		}
		last = time.Now()
		_, e := os.Stat(shot)
		writeJSON(w, map[string]any{"host": host, "shot": e == nil, "agent": agentAdmin() != ""})
	})
	mux.HandleFunc("/h/shot", func(w http.ResponseWriter, r *http.Request) {
		if !ok(r) {
			http.Error(w, "forbidden", 403)
			return
		}
		w.Header().Set("Content-Type", "image/png")
		b, _ := os.ReadFile(shot)
		w.Write(b)
	})
	mux.HandleFunc("/h/send", func(w http.ResponseWriter, r *http.Request) {
		if !ok(r) || r.Method != http.MethodPost {
			http.Error(w, "forbidden", 403)
			return
		}
		var b struct {
			Type, Action, Text string
			Shot               bool
		}
		if readBody(r, &b) != nil || (b.Type != "help" && b.Type != "fix") || (b.Type == "fix" && fixActions[b.Action].Script == "") {
			fail(w, "bad request")
			return
		}
		rid := newReqID()
		if b.Type == "help" && b.Shot {
			if sb, err := os.ReadFile(shot); err == nil {
				os.WriteFile(filepath.Join(outboxDir, "shot-"+rid+".png"), sb, 0o644)
			}
		}
		rb, _ := json.Marshal(map[string]any{"type": b.Type, "action": b.Action, "text": b.Text, "shot": b.Shot})
		if err := os.WriteFile(filepath.Join(outboxDir, "req-"+rid+".json"), rb, 0o644); err != nil {
			fail(w, "ส่งไม่ได้: ยังไม่ได้ติดตั้งส่วนช่วยเหลือในเครื่องนี้")
			return
		}
		writeJSON(w, map[string]any{"id": rid})
	})
	mux.HandleFunc("/h/res", func(w http.ResponseWriter, r *http.Request) {
		id := r.URL.Query().Get("id")
		if !ok(r) || !reqIDRe.MatchString(id) {
			http.Error(w, "forbidden", 403)
			return
		}
		last = time.Now()
		b, err := os.ReadFile(filepath.Join(outboxDir, "res-"+id+".json"))
		if err != nil {
			writeJSON(w, map[string]any{"pending": true})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Write(b)
	})
	go func() {
		for range time.Tick(15 * time.Second) {
			if time.Since(last) > 2*time.Minute {
				os.Remove(shot)
				os.Exit(0)
			}
		}
	}()
	go func() {
		time.Sleep(200 * time.Millisecond)
		openAppSize(fmt.Sprintf("http://%s/#t=%s", ln.Addr(), tok), "480,760")
	}()
	http.Serve(ln, mux)
}
