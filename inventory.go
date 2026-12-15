package main

// ข้อมูลระบบของเครื่องลูก (รุ่น, SN, ผู้ใช้, Windows ฯลฯ)
// เครื่องลูก: ตัวติดตั้งวางสคริปต์อ่านข้อมูล + งานตามเวลา (ทุกวัน 09:00 และตอนล็อกอิน)
//            สคริปต์อ่านข้อมูลอย่างเดียว แล้วส่งไฟล์ rdinfo-*.json มาหาเครื่องผู้ดูแลผ่าน Taildrop
// เครื่องผู้ดูแล: ดึงไฟล์จาก Taildrop แยก rdinfo-*.json เก็บไว้ ไฟล์อื่นย้ายไปโฟลเดอร์รับไฟล์ตามเดิม

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"sync"
	"time"
)

var (
	adminIPRe = regexp.MustCompile(`^100\.\d{1,3}\.\d{1,3}\.\d{1,3}$`)
	invNameRe = regexp.MustCompile(`^rdinfo-.*\.json$`)
	invMu     sync.Mutex
)

// ---------- เครื่องลูก (ตัวติดตั้ง) ----------

const invDir = `C:\ProgramData\RemoteDesk`

// สคริปต์ ASCII ล้วน (กันปัญหาภาษา) — ADMIN_IP ถูกแทนด้วย IP ที่ตรวจรูปแบบแล้ว
const invScript = `$ErrorActionPreference = 'SilentlyContinue'
$cs   = Get-CimInstance Win32_ComputerSystem
$bios = Get-CimInstance Win32_BIOS
$os   = Get-CimInstance Win32_OperatingSystem
$cpu  = (Get-CimInstance Win32_Processor | Select-Object -First 1).Name
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$nics = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "IPEnabled=True"
$cv   = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$ts   = Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
$tsip = (& $ts ip -4 | Select-Object -First 1)
$apps = @(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' | Where-Object { $_.DisplayName -and -not $_.SystemComponent } | ForEach-Object { "$($_.DisplayName)".Trim() } | Sort-Object -Unique | Select-Object -First 400)
$mp = Get-MpComputerStatus
$avs = @(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct | ForEach-Object { $_.displayName } | Sort-Object -Unique)
$hf = Get-HotFix | Where-Object { $_.InstalledOn } | Sort-Object InstalledOn -Descending | Select-Object -First 1
$pd = @(Get-PhysicalDisk | ForEach-Object { [ordered]@{ name = $_.FriendlyName; media = "$($_.MediaType)"; health = "$($_.HealthStatus)" } })
$crack = @()
foreach ($p in @("$env:ProgramFiles\Microsoft Office\root\vfs\System\sppc.dll", "${env:ProgramFiles(x86)}\Microsoft Office\root\vfs\System\sppc.dll", "$env:ProgramFiles\Microsoft Office\root\vfs\SystemX86\sppc.dll")) { if (Test-Path $p) { $crack += 'ohook (Office)' } }
if (Test-Path "$env:SystemRoot\SECOH-QAD.exe") { $crack += 'KMS activator' }
if (Get-ScheduledTask | Where-Object { $_.TaskName -match 'KMS|AutoPico|KMSAuto' }) { $crack += 'KMS activator' }
if (Get-Service | Where-Object { $_.Name -match 'KMSpico|KMSELDI|Service_KMS' }) { $crack += 'KMS activator' }
$crack = @($crack | Sort-Object -Unique)
$err24 = @(Get-WinEvent -FilterHashtable @{ LogName = 'System','Application'; Level = 1,2; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 500).Count
$o = [ordered]@{
  v = 1; host = $env:COMPUTERNAME; tsip = "$tsip"
  manufacturer = $cs.Manufacturer; model = $cs.Model; serial = $bios.SerialNumber
  user = $cs.UserName; domain = $cs.Domain
  os = $os.Caption; displayVersion = $cv.DisplayVersion; build = "$($os.BuildNumber).$($cv.UBR)"; arch = $os.OSArchitecture
  cpu = $cpu; ramGB = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
  diskGB = [math]::Round($disk.Size / 1GB); diskFreeGB = [math]::Round($disk.FreeSpace / 1GB)
  lan = @($nics | ForEach-Object { $_.IPAddress } | Where-Object { $_ -match '^\d+\.' -and $_ -notmatch '^100\.' })
  mac = @($nics | ForEach-Object { $_.MACAddress })
  lastBoot = $os.LastBootUpTime.ToString('o'); installDate = $os.InstallDate.ToString('o')
  collected = (Get-Date).ToString('o')
  apps = $apps; avs = $avs; errors24h = $err24; crack = $crack; disks = $pd
  defender = [ordered]@{ av = [bool]$mp.AntivirusEnabled; rt = [bool]$mp.RealTimeProtectionEnabled; sig = $(if ($mp) { $mp.AntivirusSignatureLastUpdated.ToString('o') } else { '' }) }
  lastPatch = $(if ($hf) { $hf.InstalledOn.ToString('o') } else { '' })
}
$d = 'C:\ProgramData\RemoteDesk'
New-Item -ItemType Directory -Force $d | Out-Null
$f = Join-Path $d ('rdinfo-' + $env:COMPUTERNAME + '.json')
[IO.File]::WriteAllText($f, ($o | ConvertTo-Json -Depth 4 -Compress), (New-Object Text.UTF8Encoding $false))
& $ts file cp $f 'ADMIN_IP:'
exit $LASTEXITCODE
`

const invTaskScript = `$ErrorActionPreference = 'Stop'
$a = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "C:\ProgramData\RemoteDesk\inventory.ps1"'
$t1 = New-ScheduledTaskTrigger -Daily -At 9am
$t2 = New-ScheduledTaskTrigger -AtLogOn
$t2.Delay = 'PT2M'
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
$p = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'RemoteDesk Inventory' -Action $a -Trigger @($t1, $t2) -Settings $s -Principal $p -Force | Out-Null
`

func stepInventory(admin string) {
	if runtime.GOOS != "windows" {
		ss.set("inv", "skip", "ใช้ได้เฉพาะ Windows")
		return
	}
	if !adminIPRe.MatchString(admin) {
		ss.set("inv", "warn", "ไฟล์ติดตั้งรุ่นเก่า ไม่มีที่อยู่เครื่องผู้ดูแล — สร้างไฟล์ติดตั้งใหม่")
		return
	}
	ss.progress(-1, "กำลังตั้งค่า…", "inv")
	os.MkdirAll(invDir, 0o755)
	// สคริปต์รันด้วยสิทธิ์ SYSTEM: ให้เฉพาะ SYSTEM/Administrators แก้ไฟล์ในโฟลเดอร์นี้ได้
	run(30*time.Second, "icacls", invDir, "/inheritance:r", "/grant:r", "*S-1-5-18:(OI)(CI)F", "*S-1-5-32-544:(OI)(CI)F", "*S-1-5-32-545:(OI)(CI)RX")
	script := filepath.Join(invDir, "inventory.ps1")
	if err := os.WriteFile(script, []byte(strings.ReplaceAll(invScript, "ADMIN_IP", admin)), 0o644); err != nil {
		ss.set("inv", "warn", "เขียนสคริปต์ไม่ได้: "+err.Error())
		return
	}
	task := filepath.Join(invDir, "register-task.ps1")
	os.WriteFile(task, []byte(invTaskScript), 0o644)
	out, err := run(60*time.Second, "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", task)
	os.Remove(task)
	if err != nil {
		ss.set("inv", "warn", "ตั้งงานอัปเดตรายวันไม่ได้: "+strings.TrimSpace(out))
		return
	}
	if out, err := run(90*time.Second, "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script); err != nil {
		ss.set("inv", "warn", "ตั้งอัปเดตรายวันแล้ว แต่ส่งครั้งแรกไม่สำเร็จ (เครื่องผู้ดูแลอาจปิดอยู่) จะส่งใหม่เองพรุ่งนี้หรือตอนล็อกอิน · "+strings.TrimSpace(out))
		return
	}
	ss.set("inv", "ok", "ส่งข้อมูลแล้ว · อัปเดตเองทุกวัน 09:00 และตอนล็อกอิน")
}

// ---------- เครื่องผู้ดูแล ----------

type invRecord map[string]any

func invPath() string { return filepath.Join(filepath.Dir(cfgPath()), "inventory.json") }

func invLoad() map[string]invRecord {
	m := map[string]invRecord{}
	if b, err := os.ReadFile(invPath()); err == nil {
		json.Unmarshal(b, &m)
	}
	return m
}

// invPull ดึงไฟล์ที่รออยู่ใน Taildrop: rdinfo-*.json → เก็บข้อมูล, ไฟล์อื่น → โฟลเดอร์รับไฟล์ (เหมือนกดรับไฟล์)
func invPull() (moved []string, err error) {
	invMu.Lock()
	defer invMu.Unlock()
	stage := filepath.Join(filepath.Dir(cfgPath()), "taildrop-stage")
	os.MkdirAll(stage, 0o700)
	out, e := ts(2*time.Minute, "file", "get", "--conflict=rename", stage)
	es, _ := os.ReadDir(stage)
	if e != nil && len(es) == 0 {
		if strings.Contains(strings.ToLower(out), "no files") || strings.TrimSpace(out) == "" {
			return nil, nil
		}
		return nil, fmt.Errorf("%s", strings.TrimSpace(out))
	}
	inv := invLoad()
	changed := false
	dst := recvDir()
	// ถ้าแอป Tailscale บนถาดระบบรันอยู่ มันจะรับไฟล์ไปไว้ใน Downloads/Desktop เอง → เก็บ rdinfo-*.json จากที่นั่นด้วย
	if home, e := os.UserHomeDir(); e == nil {
		for _, d := range []string{filepath.Join(home, "Downloads"), filepath.Join(home, "Desktop")} {
			ds, _ := os.ReadDir(d)
			for _, f := range ds {
				if !f.IsDir() && (invNameRe.MatchString(f.Name()) || tkNameRe.MatchString(f.Name())) {
					os.Rename(filepath.Join(d, f.Name()), filepath.Join(stage, f.Name()))
				}
			}
		}
		es, _ = os.ReadDir(stage)
	}
	for _, f := range es {
		p := filepath.Join(stage, f.Name())
		if f.IsDir() {
			continue
		}
		if tkNameRe.MatchString(f.Name()) {
			if b, e := os.ReadFile(p); e == nil && len(b) < 6<<20 {
				ingestTicket(b)
			}
			os.Remove(p)
			continue
		}
		if invNameRe.MatchString(f.Name()) {
			if b, e := os.ReadFile(p); e == nil && len(b) < 512<<10 {
				var r invRecord
				if json.Unmarshal(b, &r) == nil {
					if ip, _ := r["tsip"].(string); adminIPRe.MatchString(ip) {
						r["received"] = time.Now().Format(time.RFC3339)
						invDiff(inv[ip], r)
						inv[ip], changed = r, true
					}
				}
			}
			os.Remove(p)
			continue
		}
		os.MkdirAll(dst, 0o755)
		target := filepath.Join(dst, f.Name())
		for i := 1; ; i++ {
			if _, e := os.Stat(target); e != nil {
				break
			}
			ext := filepath.Ext(f.Name())
			target = filepath.Join(dst, fmt.Sprintf("%s (%d)%s", strings.TrimSuffix(f.Name(), ext), i, ext))
		}
		if os.Rename(p, target) == nil {
			moved = append(moved, filepath.Base(target))
		}
	}
	if changed {
		b, _ := json.Marshal(inv)
		os.WriteFile(invPath(), b, 0o600)
	}
	return moved, nil
}

// GET /api/inventory → {items: {ip: ข้อมูล}, moved: [ไฟล์อื่นที่ได้รับ], dir}
func apiInventory(w http.ResponseWriter, r *http.Request) {
	moved, err := invPull()
	res := map[string]any{"items": invLoad(), "moved": moved, "dir": recvDir()}
	if err != nil {
		res["warn"] = err.Error()
	}
	writeJSON(w, res)
}
