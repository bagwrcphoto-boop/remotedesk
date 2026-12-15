# RemoteDesk

โปรแกรมจัดการรีโมทข้ามไซต์งาน ใช้ [Tailscale](https://tailscale.com) เป็น VPN และ [RustDesk](https://rustdesk.com) เป็นตัวรีโมทหน้าจอ

- จัดกลุ่มเครื่องตามไซต์งาน ตั้งชื่อ ใส่โน้ต ผู้ติดต่อ
- ตัวติดตั้งเครื่องลูกไฟล์เดียว (`RemoteDesk-Setup.exe`) สร้างจากหน้าตั้งค่า
- ข้อมูลระบบเครื่องลูก (รุ่น, SN, ผู้ใช้, Windows) และป้ายเตือนเครื่องที่ต้องดูแล
- ประวัติรีโมท + บันทึกงานซ่อม, ส่งออกรายการเครื่องเป็น Excel
- ดูบนมือถือผ่าน VPN (ดูอย่างเดียว)

## ดาวน์โหลด

ไฟล์ล่าสุด: [`release/RemoteDesk.exe`](release/RemoteDesk.exe) (Windows) — โปรแกรมที่ติดตั้งแล้วจะเช็กและอัปเดตเองจาก [`release/version.json`](release/version.json)

## Build

ต้องใช้ Go 1.22+ (ไม่มี dependency ภายนอก)

```sh
GOOS=windows GOARCH=amd64 go build -ldflags "-s -w -H windowsgui" -o RemoteDesk.exe .
```

ออกเวอร์ชันใหม่: แก้ `appVersion` ใน `main.go` แล้วรัน `scripts/release.sh "หมายเหตุ"` แล้ว commit โฟลเดอร์ `release/`

ไม่มี key หรือรหัสผ่านอยู่ในโค้ด ค่าเหล่านั้นเก็บในเครื่องผู้ใช้ (`%AppData%\RemoteDesk\config.json`) เท่านั้น
