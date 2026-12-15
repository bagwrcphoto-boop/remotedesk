#!/bin/sh
# สร้างไฟล์สำหรับอัปเดตอัตโนมัติ: release/RemoteDesk.exe + release/version.json
# ใช้: scripts/release.sh "หมายเหตุเวอร์ชันนี้"   (เวอร์ชันอ่านจาก appVersion ใน main.go)
set -e
cd "$(dirname "$0")/.."
V=$(sed -n 's/^const appVersion = "\(.*\)"/\1/p' main.go)
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o release/RemoteDesk.exe .
SHA=$(sha256sum release/RemoteDesk.exe | cut -d' ' -f1)
SIZE=$(stat -c %s release/RemoteDesk.exe)
printf '{\n  "version": "%s",\n  "sha256": "%s",\n  "size": %s,\n  "notes": "%s"\n}\n' "$V" "$SHA" "$SIZE" "$1" > release/version.json
cat release/version.json
