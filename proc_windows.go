//go:build windows

package main

import (
	"os/exec"
	"syscall"
)

// hide stops a console window from flashing for each helper command.
func hide(c *exec.Cmd) {
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
}

// deleteLater ลบไฟล์หลังโปรแกรมนี้ปิดไปแล้ว (ไฟล์ .exe ที่กำลังรันลบตัวเองไม่ได้)
func deleteLater(path string) {
	c := exec.Command("cmd.exe")
	c.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: 0x08000000,
		CmdLine:       `cmd.exe /c ping -n 4 127.0.0.1 >nul & del /f /q "` + path + `"`,
	}
	if c.Start() == nil {
		go c.Wait()
	}
}
