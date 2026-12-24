package main

// ข้อมูลระบบของเครื่องลูก (รุ่น, SN, ผู้ใช้, Windows ฯลฯ)
// เครื่องลูก: ตัวติดตั้งวางสคริปต์อ่านข้อมูล + งานตามเวลา (ทุก 30 นาที และตอนล็อกอิน)
//            สคริปต์อ่านข้อมูลอย่างเดียว แล้วส่งไฟล์ rdinfo-*.json มาหาเครื่องผู้ดูแลผ่าน Taildrop
// เครื่องผู้ดูแล: ดึงไฟล์จาก Taildrop แยก rdinfo-*.json เก็บไว้ ไฟล์อื่นย้ายไปโฟลเดอร์รับไฟล์ตามเดิม

import (
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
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
$appsx = @(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*' | Where-Object { $_.DisplayName -and -not $_.SystemComponent } | Sort-Object DisplayName -Unique | Select-Object -First 400 | ForEach-Object { [ordered]@{ n = "$($_.DisplayName)".Trim(); v = "$($_.DisplayVersion)"; p = "$($_.Publisher)"; d = "$($_.InstallDate)"; mb = $(if ($_.EstimatedSize) { [math]::Round($_.EstimatedSize / 1024) } else { 0 }) } })
$mp = Get-MpComputerStatus
$avs = @(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct | ForEach-Object { $_.displayName } | Sort-Object -Unique)
$hf = Get-HotFix | Where-Object { $_.InstalledOn } | Sort-Object InstalledOn -Descending | Select-Object -First 1
$pd = @(Get-PhysicalDisk | ForEach-Object { [ordered]@{ name = $_.FriendlyName; media = "$($_.MediaType)"; health = "$($_.HealthStatus)" } })
$crack = @()
# Office ที่ใช้ ohook (sppc.dll ใน vfs ของ Office) — Office เห็นว่า Activate แล้ว แม้สิทธิ์ใน Windows จะยังไม่ Activate
$ohook = [bool](@("$env:ProgramFiles\Microsoft Office\root\vfs\System\sppc.dll", "${env:ProgramFiles(x86)}\Microsoft Office\root\vfs\System\sppc.dll", "$env:ProgramFiles\Microsoft Office\root\vfs\SystemX86\sppc.dll") | Where-Object { Test-Path $_ })
if (Test-Path "$env:SystemRoot\SECOH-QAD.exe") { $crack += 'KMS activator' }
if (Get-ScheduledTask | Where-Object { $_.TaskName -match 'KMS|AutoPico|KMSAuto' }) { $crack += 'KMS activator' }
if (Get-Service | Where-Object { $_.Name -match 'KMSpico|KMSELDI|Service_KMS' }) { $crack += 'KMS activator' }
$crack = @($crack | Sort-Object -Unique)
$err24 = @(Get-WinEvent -FilterHashtable @{ LogName = 'System','Application'; Level = 1,2; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 500).Count
$dev = [ordered]@{}
try {
  $jobs = @{}; Get-CimInstance Win32_PrintJob | ForEach-Object { $k = ($_.Name -split ',')[0]; $jobs[$k] = 1 + [int]$jobs[$k] }
  $drv = @{}; Get-PrinterDriver | ForEach-Object { $v = $_.DriverVersion; $ver = if ($v) { '{0}.{1}.{2}.{3}' -f (($v -shr 48) -band 0xffff), (($v -shr 32) -band 0xffff), (($v -shr 16) -band 0xffff), ($v -band 0xffff) } else { '' }; $drv[$_.Name] = @($ver, $(if ($_.DriverDate) { $_.DriverDate.ToString('yyyy-MM-dd') } else { '' })) }
  $ports = @{}; Get-PrinterPort | ForEach-Object { $ports[$_.Name] = "$($_.PrinterHostAddress)" }
  $dev.printers = @(Get-Printer | ForEach-Object { $d = $drv[$_.DriverName]; [ordered]@{ name = $_.Name; driver = $_.DriverName; ver = "$($d[0])"; date = "$($d[1])"; port = $_.PortName; host = "$($ports[$_.PortName])"; type = "$($_.Type)"; shared = [bool]$_.Shared; status = "$($_.PrinterStatus)"; jobs = [int]$jobs[$_.Name]; def = $false } })
  $dp = Get-CimInstance Win32_Printer -Filter 'Default=True' | Select-Object -First 1
  foreach ($x in $dev.printers) { if ($dp -and $x.name -eq $dp.Name) { $x.def = $true }; if ($dp -and $x.name -eq $dp.Name -and $dp.WorkOffline) { $x.status = 'Offline' } }
} catch {}
try {
  $s2 = { param($a) if ($a) { -join ($a | Where-Object { $_ -gt 0 } | ForEach-Object { [char]$_ }) } else { '' } }
  $bp = @{}; Get-CimInstance -Namespace root/wmi WmiMonitorBasicDisplayParams | ForEach-Object { $bp[$_.InstanceName] = $_ }
  $dev.monitors = @(Get-CimInstance -Namespace root/wmi WmiMonitorID | ForEach-Object { $b = $bp[$_.InstanceName]; $in = if ($b -and $b.MaxHorizontalImageSize) { [math]::Round([math]::Sqrt([math]::Pow($b.MaxHorizontalImageSize, 2) + [math]::Pow($b.MaxVerticalImageSize, 2)) / 2.54) } else { 0 }; [ordered]@{ maker = (& $s2 $_.ManufacturerName); name = (& $s2 $_.UserFriendlyName); serial = (& $s2 $_.SerialNumberID); year = [int]$_.YearOfManufacture; inch = $in; active = [bool]$_.Active; internal = ($_.InstanceName -match 'DISPLAY\\(LGD|AUO|BOE|SDC|CMN|SHP|IVO|LEN)') } })
} catch {}
try {
  $skip = 'USB Root Hub|Generic USB Hub|USB Composite Device|Host Controller|USB Root|Hub'
  $seen = @{}
  $dev.usb = @(Get-CimInstance Win32_PnPEntity | Where-Object { $_.DeviceID -match '^USB\\VID_([0-9A-F]{4})&PID_([0-9A-F]{4})\\' -and $_.Name -notmatch $skip -and $_.PNPClass -ne 'USB' } | ForEach-Object { $null = $_.DeviceID -match 'VID_([0-9A-F]{4})&PID_([0-9A-F]{4})'; $id = "$($matches[1]):$($matches[2])"; if (-not $seen[$id]) { $seen[$id] = 1; [ordered]@{ id = $id; name = $_.Name; maker = $_.Manufacturer; cls = "$($_.PNPClass)"; err = [int]$_.ConfigManagerErrorCode } } })
} catch {}
try {
  $dev.audio = @(Get-CimInstance Win32_SoundDevice | ForEach-Object { [ordered]@{ name = $_.Name; maker = $_.Manufacturer; err = [int]$_.ConfigManagerErrorCode } })
  $dev.bt = @(Get-PnpDevice -Class Bluetooth | Where-Object { $_.InstanceId -match '^(BTHENUM\\DEV_|BTHLE\\DEV_)' } | ForEach-Object { $c = (Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName '{83DA6326-97A6-4088-9453-A1923F573B29} 15').Data; [ordered]@{ name = $_.FriendlyName; conn = $(if ($c -eq $null) { 'unknown' } elseif ($c) { 'yes' } else { 'no' }); err = $(if ($_.Status -eq 'Error') { 1 } else { 0 }) } })
} catch {}
try {
  $wl = netsh wlan show interfaces
  $ssid = ($wl | Where-Object { $_ -match '^\s*SSID\s*:' } | Select-Object -First 1) -replace '^\s*SSID\s*:\s*', ''
  $sig = 0; foreach ($l in $wl) { if ($l -match '\s(\d{1,3})%\s*$') { $sig = [int]$matches[1]; break } }
  $dev.nets = @(Get-NetAdapter -Physical | ForEach-Object { $ix = $_.ifIndex; $wifi = ($_.PhysicalMediaType -match '802\.11' -or $_.InterfaceDescription -match 'Wi-?Fi|Wireless|WLAN'); [ordered]@{ name = $_.InterfaceDescription; alias = $_.Name; wifi = $wifi; up = ($_.Status -eq 'Up'); status = "$($_.Status)"; speed = "$($_.LinkSpeed)"; mac = $_.MacAddress; ip = @(Get-NetIPAddress -InterfaceIndex $ix -AddressFamily IPv4 | ForEach-Object { $_.IPAddress }); dns = @((Get-DnsClientServerAddress -InterfaceIndex $ix -AddressFamily IPv4).ServerAddresses); gw = "$((Get-NetRoute -InterfaceIndex $ix -DestinationPrefix '0.0.0.0/0' | Select-Object -First 1).NextHop)"; ssid = $(if ($wifi -and $_.Status -eq 'Up') { "$ssid".Trim() } else { '' }); signal = $(if ($wifi -and $_.Status -eq 'Up') { $sig } else { 0 }) } })
} catch {}
try {
  $tcp = { param($h) $c = New-Object Net.Sockets.TcpClient; try { $ok = $c.ConnectAsync($h, 445).Wait(1200) -and $c.Connected } catch { $ok = $false }; $c.Close(); $ok }
  $dev.drives = @(Get-ChildItem 'Registry::HKEY_USERS' | Where-Object { $_.PSChildName -match '^S-1-5-21-[\d-]+$' } | ForEach-Object { $sid = $_.PSChildName; $u = try { (New-Object Security.Principal.SecurityIdentifier $sid).Translate([Security.Principal.NTAccount]).Value } catch { $sid }; Get-ChildItem "Registry::HKEY_USERS\$sid\Network" | ForEach-Object { $rp = (Get-ItemProperty $_.PSPath).RemotePath; $h = if ($rp -match '^\\\\([^\\]+)') { $matches[1] } else { '' }; [ordered]@{ letter = $_.PSChildName.ToUpper(); path = "$rp"; host = $h; user = $u; ok = $(if ($h) { [bool](& $tcp $h) } else { $false }) } } })
} catch {}
try {
  $bs = Get-CimInstance -Namespace root/wmi BatteryStaticData | Select-Object -First 1
  $bf = Get-CimInstance -Namespace root/wmi BatteryFullChargedCapacity | Select-Object -First 1
  $bc = Get-CimInstance -Namespace root/wmi BatteryCycleCount | Select-Object -First 1
  if ($bs -and $bs.DesignedCapacity -gt 0) { $dev.battery = [ordered]@{ design = [int]$bs.DesignedCapacity; full = [int]$bf.FullChargedCapacity; cycles = [int]$bc.CycleCount } }
} catch {}
try {
  $gws = @($dev.nets | ForEach-Object { $_.gw } | Where-Object { $_ })
  $pre = @($dev.nets | Where-Object { $_.up } | ForEach-Object { $_.ip } | ForEach-Object { ($_ -split '\.')[0..2] -join '.' })
  $dev.lan = @(Get-NetNeighbor -AddressFamily IPv4 | Where-Object { $_.State -in 'Reachable','Stale','Delay','Probe','Permanent' -and $_.LinkLayerAddress -and $_.LinkLayerAddress -notmatch '^(00-00-00-00-00-00|FF-FF-FF-FF-FF-FF|01-00-5E)' -and $pre -contains (($_.IPAddress -split '\.')[0..2] -join '.') -and $_.IPAddress -notmatch '\.255$' } | Select-Object -First 60 | ForEach-Object { $n = ''; if ($_.State -ne 'Permanent') { $n = (Resolve-DnsName $_.IPAddress -Type PTR -QuickTimeout -DnsOnly | Select-Object -First 1).NameHost }; [ordered]@{ ip = $_.IPAddress; mac = ($_.LinkLayerAddress -replace '-', ':'); name = "$n"; state = "$($_.State)"; gw = ($gws -contains $_.IPAddress) } })
} catch {}
# อัปเดต Windows ที่ค้าง (ใช้ผลสแกนล่าสุดของ Windows เอง = เร็ว ไม่ยิงเน็ตทุกรอบ)
$pupd = @()
try {
  $sess = New-Object -ComObject Microsoft.Update.Session
  $srch = $sess.CreateUpdateSearcher(); $srch.Online = $false
  $res = $srch.Search("IsInstalled=0 AND IsHidden=0 AND Type='Software'")
  foreach ($u in $res.Updates) {
    $kb = ''; foreach ($k in $u.KBArticleIDs) { $kb = 'KB' + $k }
    $ti = "$($u.Title)"; if ($ti.Length -gt 140) { $ti = $ti.Substring(0, 140) }
    $pupd += [ordered]@{ kb = $kb; title = $ti; sev = "$($u.MsrcSeverity)" }
    if ($pupd.Count -ge 60) { break }
  }
} catch {}
$lic = @()
try {
  $lic = @(Get-CimInstance SoftwareLicensingProduct -Filter "PartialProductKey IS NOT NULL AND (ApplicationID='55c92734-d682-4d71-983e-d6ec3f16059f' OR ApplicationID='0ff1ce15-a989-479d-af46-f275c6370663')" | ForEach-Object { [ordered]@{ app = $(if ("$($_.ApplicationID)" -like '55c9*') { 'win' } else { 'office' }); name = "$($_.Name)"; desc = "$($_.Description)"; st = [int]$_.LicenseStatus; grace = [int]$_.GracePeriodRemaining } })
} catch {}
$c2r = "$((Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration').ProductReleaseIds)"
# สถานะที่ตัว Office แสดงจริง: เรียก SLGetLicensingStatusInformation ผ่าน sppc.dll ชุดที่ Office ใช้ (1 = Activate, 0 = ยัง, ไม่มีค่า = อ่านไม่ได้)
$offSeen = $null
$rdSL = @'
function RdOffSeen($dll) {
  $n = 'RdSL' + [guid]::NewGuid().ToString('N')
  $src = 'using System; using System.Runtime.InteropServices; public static class ' + $n + ' {' +
    ' [DllImport(@"' + $dll + '")] static extern int SLOpen(out IntPtr h);' +
    ' [DllImport(@"' + $dll + '")] static extern int SLClose(IntPtr h);' +
    ' [DllImport(@"' + $dll + '", CharSet=CharSet.Unicode)] static extern int SLGetLicensingStatusInformation(IntPtr h, ref Guid app, IntPtr sku, string right, out uint n, out IntPtr st);' +
    ' [DllImport("kernel32.dll")] static extern IntPtr LocalFree(IntPtr p);' +
    ' public static int Get() { IntPtr h; if (SLOpen(out h) != 0) return -1; try { Guid app = new Guid("0ff1ce15-a989-479d-af46-f275c6370663"); uint n; IntPtr p;' +
    ' if (SLGetLicensingStatusInformation(h, ref app, IntPtr.Zero, null, out n, out p) != 0 || n == 0) return -1; int r = 0;' +
    ' for (int i = 0; i < n; i++) { if (Marshal.ReadInt32(p, i * 40 + 16) == 1) r = 1; } LocalFree(p); return r; } finally { SLClose(h); } } }'
  Add-Type -TypeDefinition $src
  return [int](Invoke-Expression "[$n]::Get()")
}
'@
try {
  $o64 = "$env:ProgramFiles\Microsoft Office\root\vfs\System\sppc.dll"
  $o32 = "${env:ProgramFiles(x86)}\Microsoft Office\root\vfs\System\sppc.dll"
  if ($c2r -or (Test-Path $o64) -or (Test-Path $o32)) {
    if (Test-Path $o64) { . ([scriptblock]::Create($rdSL)); $v = RdOffSeen $o64 }
    elseif (Test-Path $o32) {
      $cmd = $rdSL + [Environment]::NewLine + "RdOffSeen '" + $o32 + "'"
      $v = & "$env:SystemRoot\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -EncodedCommand ([Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd)))
    } else { . ([scriptblock]::Create($rdSL)); $v = RdOffSeen "$env:SystemRoot\System32\sppc.dll" }
    $v = [int]("$(@($v)[-1])".Trim())
    if ($v -eq 0 -or $v -eq 1) { $offSeen = $v }
  }
} catch {}
$rdid = ''
foreach ($rdt in @("$env:WINDIR\ServiceProfiles\LocalService\AppData\Roaming\RustDesk\config\RustDesk.toml", "$env:WINDIR\System32\config\systemprofile\AppData\Roaming\RustDesk\config\RustDesk.toml")) {
  if (-not $rdid -and (Test-Path $rdt)) { $rdm = Select-String -Path $rdt -Pattern "^id\s*=\s*'(\d{6,12})'" | Select-Object -First 1; if ($rdm) { $rdid = $rdm.Matches[0].Groups[1].Value } }
}
$rdx = 'C:\Program Files\RustDesk\rustdesk.exe'
if (-not $rdid -and (Test-Path $rdx)) {
  $rdtmp = Join-Path $env:TEMP 'rdid.txt'
  $rp = Start-Process -FilePath $rdx -ArgumentList '--get-id' -NoNewWindow -RedirectStandardOutput $rdtmp -PassThru
  if (-not $rp.WaitForExit(15000)) { $rp.Kill() }
  $rdv = (Get-Content $rdtmp -Raw) -replace '\s', ''
  if ($rdv -match '^\d{6,12}$') { $rdid = $rdv }
  Remove-Item $rdtmp -Force
}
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
  dev = $dev; lic = $lic; officeIds = $c2r; ohook = $ohook; officeSeen = $offSeen; rdid = $rdid
  apps = $apps; appsx = $appsx; avs = $avs; errors24h = $err24; crack = $crack; disks = $pd
  defender = [ordered]@{ av = [bool]$mp.AntivirusEnabled; rt = [bool]$mp.RealTimeProtectionEnabled; sig = $(if ($mp) { $mp.AntivirusSignatureLastUpdated.ToString('o') } else { '' }) }
  lastPatch = $(if ($hf) { $hf.InstalledOn.ToString('o') } else { '' })
  pupd = $pupd
  ver = 'RDVER'
  job = $(try { (Get-Content "$env:ProgramData\RemoteDesk\job" -Raw -ErrorAction Stop).Trim() } catch { '' })
  updErr = $(try { (Get-Content "$env:ProgramData\RemoteDesk\update-error" -Raw -ErrorAction Stop).Trim() } catch { '' })
}
$d = 'C:\ProgramData\RemoteDesk'
New-Item -ItemType Directory -Force $d | Out-Null
$f = Join-Path $d ('rdinfo-' + $env:COMPUTERNAME + '.json')
[IO.File]::WriteAllText($f, ($o | ConvertTo-Json -Depth 6 -Compress), (New-Object Text.UTF8Encoding $false))
$ok = $false
$body = [IO.File]::ReadAllBytes($f)
foreach ($a in ('ADMIN_IP'.Split(','))) {
  $sent = $false
  try { $r = Invoke-WebRequest -UseBasicParsing -Method Post -Uri ('http://' + $a + ':47803/inv') -Body $body -ContentType 'application/json' -TimeoutSec 20; if ($r.StatusCode -eq 200) { $sent = $true } } catch {}
  if (-not $sent) { & $ts file cp $f ($a + ':'); if ($LASTEXITCODE -eq 0) { $sent = $true } }
  if ($sent) { $ok = $true }
}
if ($ok) { exit 0 } else { exit 1 }
`

const invTaskScript = `$ErrorActionPreference = 'Stop'
$a = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "C:\ProgramData\RemoteDesk\inventory.ps1"'
$t1 = New-ScheduledTaskTrigger -Once -At (Get-Date).Date.AddHours(9) -RepetitionInterval (New-TimeSpan -Minutes 30)
$t2 = New-ScheduledTaskTrigger -AtLogOn
$t2.Delay = 'PT2M'
$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
$p = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'RemoteDesk Inventory' -Action $a -Trigger @($t1, $t2) -Settings $s -Principal $p -Force | Out-Null
`

func stepInventory(admin string) {
	if runtime.GOOS != "windows" {
		ss.set("inv", "skip", "ใช้ได้เฉพาะ Windows")
		return
	}
	var ips []string // เครื่องผู้ดูแลทุกเครื่อง (คั่นด้วย ,) — ส่งให้ทุกเครื่องที่เปิดอยู่
	for _, a := range strings.Split(admin, ",") {
		if a = strings.TrimSpace(a); adminIPRe.MatchString(a) {
			ips = append(ips, a)
		}
	}
	if len(ips) == 0 {
		ss.set("inv", "warn", "ไฟล์ติดตั้งรุ่นเก่า ไม่มีที่อยู่เครื่องผู้ดูแล — สร้างไฟล์ติดตั้งใหม่")
		return
	}
	admin = strings.Join(ips, ",")
	ss.progress(-1, "กำลังตั้งค่า…", "inv")
	os.MkdirAll(invDir, 0o755)
	// สคริปต์รันด้วยสิทธิ์ SYSTEM: ให้เฉพาะ SYSTEM/Administrators แก้ไฟล์ในโฟลเดอร์นี้ได้
	run(30*time.Second, "icacls", invDir, "/inheritance:r", "/grant:r", "*S-1-5-18:(OI)(CI)F", "*S-1-5-32-544:(OI)(CI)F", "*S-1-5-32-545:(OI)(CI)RX")
	script := filepath.Join(invDir, "inventory.ps1")
	if err := os.WriteFile(script, []byte(strings.ReplaceAll(strings.ReplaceAll(invScript, "ADMIN_IP", admin), "RDVER", appVersion)), 0o644); err != nil {
		ss.set("inv", "warn", "เขียนสคริปต์ไม่ได้: "+err.Error())
		return
	}
	task := filepath.Join(invDir, "register-task.ps1")
	os.WriteFile(task, []byte(invTaskScript), 0o644)
	out, err := run(60*time.Second, "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", task)
	os.Remove(task)
	if err != nil {
		ss.set("inv", "warn", "ตั้งงานอัปเดตอัตโนมัติไม่ได้: "+psClean(strings.TrimSpace(out)))
		return
	}
	if out, err := run(90*time.Second, "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script); err != nil {
		ss.set("inv", "warn", "ตั้งอัปเดตอัตโนมัติแล้ว แต่ส่งครั้งแรกไม่สำเร็จ (เครื่องผู้ดูแลอาจปิดอยู่) จะส่งใหม่เองใน 30 นาที · "+psClean(strings.TrimSpace(out)))
		return
	}
	ss.set("inv", "ok", "ส่งข้อมูลแล้ว · อัปเดตเองทุก 30 นาที และตอนล็อกอิน")
}

// ---------- เครื่องผู้ดูแล ----------

// รับข้อมูลระบบจากเครื่องลูกผ่าน VPN ตรง (HTTP บน IP Tailscale ของเครื่องนี้ พอร์ต 47803)
// ใช้แทน Taildrop ซึ่งส่งไม่ได้เมื่อเครื่องลูกติด tag (กุญแจที่สร้างผ่าน OAuth)
// - ฟังเฉพาะ IP Tailscale · รับเฉพาะจาก IP ที่เป็นเครื่องในวงตอนนี้ · เก็บข้อมูลไว้ใต้ IP ผู้ส่งจริงเท่านั้น
// เครื่องลูกส่งข้อมูลมาที่ http://<IP VPN ผู้ดูแล>:47803/inv — รับบนเซิร์ฟเวอร์ซิงก์ (พอร์ตเดียวกัน ดู syncMux)

func invPeerIP(ip string) bool {
	st, err := tailscaleStatus()
	if err != nil {
		return false
	}
	for _, p := range st.Peer {
		if p != nil && ipv4(p.TailscaleIPs) == ip {
			return true
		}
	}
	return false
}

func invReceive(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" {
		http.NotFound(w, r)
		return
	}
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	if !adminIPRe.MatchString(host) || !invPeerIP(host) {
		http.Error(w, "forbidden", http.StatusForbidden)
		return
	}
	b, err := io.ReadAll(io.LimitReader(r.Body, 512<<10+1))
	if err != nil || len(b) > 512<<10 {
		http.Error(w, "too large", http.StatusRequestEntityTooLarge)
		return
	}
	var rec invRecord
	if json.Unmarshal(b, &rec) != nil {
		http.Error(w, "bad json", http.StatusBadRequest)
		return
	}
	rec["tsip"] = host // เชื่อ IP ผู้ส่งจริง ไม่เชื่อค่าในไฟล์
	rec["received"] = time.Now().Format(time.RFC3339)
	if j, _ := rec["job"].(string); j != "" {
		hn, _ := rec["name"].(string)
		go mkOnReport(j, host, hn)
	}
	invMu.Lock()
	inv := invLoad()
	first := inv[host] == nil // ไม่เคยส่งข้อมูลเข้ามาก่อน = เครื่องใหม่
	invDiff(inv[host], rec)
	inv[host] = rec
	out, _ := json.Marshal(inv)
	os.WriteFile(invPath(), out, 0o600)
	invMu.Unlock()
	if first {
		name, _ := rec["name"].(string)
		if name == "" {
			name = host
		}
		cfgMu.Lock()
		grp := ""
		if l, ok := cfg.Labels[host]; ok && l.GroupID != "" {
			for _, g := range cfg.Groups {
				if g.ID == l.GroupID {
					grp = g.Name
					break
				}
			}
		}
		cfgMu.Unlock()
		line := esc(name)
		if grp != "" {
			line += " · " + esc(grp)
		}
		notify("pc.new", "🆕 <b>เครื่องใหม่เข้าระบบ</b>\n"+line+" · "+host)
	}
	w.Write([]byte("ok"))
}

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
		if strings.Contains(strings.ToLower(out), "no files") || psClean(strings.TrimSpace(out)) == "" {
			return nil, nil
		}
		return nil, fmt.Errorf("%s", psClean(strings.TrimSpace(out)))
	}
	inv := invLoad()
	changed := false
	dst := recvDir()
	// ถ้าแอป Tailscale บนถาดระบบรันอยู่ มันจะรับไฟล์ไปไว้ใน Downloads/Desktop เอง → เก็บ rdinfo-*.json จากที่นั่นด้วย
	if home, e := os.UserHomeDir(); e == nil {
		for _, d := range []string{filepath.Join(home, "Downloads"), filepath.Join(home, "Desktop")} {
			ds, _ := os.ReadDir(d)
			for _, f := range ds {
				if !f.IsDir() && invNameRe.MatchString(f.Name()) {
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

// invDiff: เทียบรายการโปรแกรมกับครั้งก่อน เก็บความเปลี่ยนแปลงไว้ 7 วัน
func invDiff(prev, cur invRecord) {
	list := func(r invRecord) map[string]bool {
		m := map[string]bool{}
		if a, ok := r["apps"].([]any); ok {
			for _, x := range a {
				if s, ok := x.(string); ok {
					m[s] = true
				}
			}
		}
		return m
	}
	devDiff(prev, cur)
	if prev == nil {
		return
	}
	// ฮาร์ดแวร์เปลี่ยน (RAM, ดิสก์, รุ่น, SN) → เก็บเป็นประวัติให้ช่างเห็น
	hwKeys := []struct{ k, lab string }{{"ramGB", "RAM (GB)"}, {"diskGB", "Disk C: (GB)"}, {"model", "Model"}, {"serial", "SN"}, {"cpu", "CPU"}}
	var hw []any
	if h, ok := prev["hwlog"].([]any); ok {
		hw = h
	}
	for _, x := range hwKeys {
		a, b := fmt.Sprint(prev[x.k]), fmt.Sprint(cur[x.k])
		if prev[x.k] != nil && cur[x.k] != nil && a != b && a != "" && b != "" {
			hw = append(hw, map[string]any{"at": time.Now().Format(time.RFC3339), "what": x.lab, "from": a, "to": b})
		}
	}
	if len(hw) > 30 {
		hw = hw[len(hw)-30:]
	}
	if len(hw) > 0 {
		cur["hwlog"] = hw
	}
	pa, ca := list(prev), list(cur)
	if len(pa) == 0 || len(ca) == 0 {
		for _, k := range []string{"chg", "applog"} {
			if c, ok := prev[k]; ok {
				cur[k] = c
			}
		}
		return
	}
	var add, rem []string
	for k := range ca {
		if !pa[k] {
			add = append(add, k)
		}
	}
	for k := range pa {
		if !ca[k] {
			rem = append(rem, k)
		}
	}
	sort.Strings(add)
	sort.Strings(rem)
	var alog []any
	if l, ok := prev["applog"].([]any); ok {
		alog = l
	}
	if len(add)+len(rem) > 0 {
		c := map[string]any{"at": time.Now().Format(time.RFC3339), "added": add, "removed": rem}
		cur["chg"] = c
		alog = append(alog, c)
		if len(alog) > 30 {
			alog = alog[len(alog)-30:]
		}
	}
	if len(alog) > 0 {
		cur["applog"] = alog
	}
	if len(add)+len(rem) > 0 {
	} else if c, ok := prev["chg"].(map[string]any); ok {
		if at, _ := c["at"].(string); at != "" {
			if t, err := time.Parse(time.RFC3339, at); err == nil && time.Since(t) < 7*24*time.Hour {
				cur["chg"] = c
			}
		}
	}
}
