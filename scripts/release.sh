#!/bin/sh
# สร้างไฟล์สำหรับอัปเดตอัตโนมัติ: release/RemoteDesk.exe + release/version.json
# ใช้: scripts/release.sh "หมายเหตุเวอร์ชันนี้"   (เวอร์ชันอ่านจาก appVersion ใน main.go)
set -e
cd "$(dirname "$0")/.."
V=$(sed -n 's/^const appVersion = "\(.*\)"/\1/p' main.go)
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o release/RemoteDesk.exe .
SHA=$(sha256sum release/RemoteDesk.exe | cut -d' ' -f1)
SIZE=$(stat -c %s release/RemoteDesk.exe)
# ตัวติดตั้งเครื่องลูกแบบรหัสจับคู่ (โหลดจาก GitHub แทน Funnel ที่ช้า): ตัวโปรแกรม + ที่อยู่ลิงก์ของคอมแอดมิน — ไม่มีกุญแจ/รหัส
CU=""
if [ -s release/client-url.txt ]; then
  CU=$(head -n1 release/client-url.txt | tr -d '\r\n ')
  B64=$(printf '{"k":"","p":"","pu":"%s"}' "$CU" | base64 -w0)
  { cat release/RemoteDesk.exe; printf '\n--RDSETUP1--%s--RDEND--\n' "$B64"; } > release/RemoteDesk-Client.exe
fi
printf '{\n  "version": "%s",\n  "sha256": "%s",\n  "size": %s,\n  "clientUrl": "%s",\n  "notes": "%s"\n}\n' "$V" "$SHA" "$SIZE" "$CU" "$1" > release/version.json
cat release/version.json
