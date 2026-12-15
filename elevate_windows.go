//go:build windows

package main

import (
	"os"
	"syscall"
	"unsafe"
)

var (
	shell32        = syscall.NewLazyDLL("shell32.dll")
	procIsAdmin    = shell32.NewProc("IsUserAnAdmin")
	procShellExecW = shell32.NewProc("ShellExecuteW")
)

func isAdmin() bool {
	r, _, _ := procIsAdmin.Call()
	return r != 0
}

// relaunchAsAdmin เปิดตัวเองใหม่แบบผู้ดูแล (Windows จะขึ้นหน้าต่าง UAC ให้ผู้ใช้กด Yes)
func relaunchAsAdmin(params string) bool {
	exe, err := os.Executable()
	if err != nil {
		return false
	}
	verb, _ := syscall.UTF16PtrFromString("runas")
	file, _ := syscall.UTF16PtrFromString(exe)
	args, _ := syscall.UTF16PtrFromString(params)
	r, _, _ := procShellExecW.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(file)), uintptr(unsafe.Pointer(args)), 0, 1)
	return r > 32
}
