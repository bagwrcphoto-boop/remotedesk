//go:build windows

package main

import (
	"sync"
	"syscall"
	"time"
	"unsafe"
)

// หน้าต่างแอป (Edge/Chrome --app) ใช้ favicon 16px ขยายเป็นไอคอนบน taskbar จึงเบลอ
// ตัวนี้คอยตั้งไอคอนของหน้าต่าง RemoteDesk เป็นไอคอนจาก .exe (มีครบ 16–256px) แทน
var (
	u32            = syscall.NewLazyDLL("user32.dll")
	k32            = syscall.NewLazyDLL("kernel32.dll")
	pEnumWindows   = u32.NewProc("EnumWindows")
	pGetClassName  = u32.NewProc("GetClassNameW")
	pGetWindowText = u32.NewProc("GetWindowTextW")
	pIsWindowVis   = u32.NewProc("IsWindowVisible")
	pSendMessage   = u32.NewProc("SendMessageW")
	pLoadImage     = u32.NewProc("LoadImageW")
	pGetDpiForWin  = u32.NewProc("GetDpiForWindow")
	pGetModuleHndl = k32.NewProc("GetModuleHandleW")
	appIconOnce    sync.Once
	appIconCache   = map[int]uintptr{}
	appIconMu      sync.Mutex
)

const (
	wmGetIcon = 0x007F
	wmSetIcon = 0x0080
	iconSmall = 0
	iconBig   = 1
	imageIcon = 1
)

func appIconHandle(px int) uintptr {
	appIconMu.Lock()
	defer appIconMu.Unlock()
	if h, ok := appIconCache[px]; ok {
		return h
	}
	mod, _, _ := pGetModuleHndl.Call(0)
	h, _, _ := pLoadImage.Call(mod, 1, imageIcon, uintptr(px), uintptr(px), 0) // RT_GROUP_ICON #1
	if h != 0 {
		appIconCache[px] = h
	}
	return h
}

var appIconCB uintptr

func appIconFix() {
	if appIconCB == 0 {
		appIconCB = syscall.NewCallback(appIconEach)
	}
	pEnumWindows.Call(appIconCB, 0)
}

func appIconEach(hwnd, _ uintptr) uintptr {
	{
		if v, _, _ := pIsWindowVis.Call(hwnd); v == 0 {
			return 1
		}
		cls := make([]uint16, 64)
		pGetClassName.Call(hwnd, uintptr(unsafe.Pointer(&cls[0])), 64)
		if syscall.UTF16ToString(cls) != "Chrome_WidgetWin_1" {
			return 1
		}
		tt := make([]uint16, 128)
		pGetWindowText.Call(hwnd, uintptr(unsafe.Pointer(&tt[0])), 128)
		if syscall.UTF16ToString(tt) != "RemoteDesk" {
			return 1
		}
		dpi := uintptr(96)
		if pGetDpiForWin.Find() == nil {
			if d, _, _ := pGetDpiForWin.Call(hwnd); d > 0 {
				dpi = d
			}
		}
		big, small := appIconHandle(int(48*dpi/96)), appIconHandle(int(16*dpi/96))
		if big == 0 || small == 0 {
			return 1
		}
		if cur, _, _ := pSendMessage.Call(hwnd, wmGetIcon, iconBig, 0); cur != big {
			pSendMessage.Call(hwnd, wmSetIcon, iconBig, big)
		}
		if cur, _, _ := pSendMessage.Call(hwnd, wmGetIcon, iconSmall, 0); cur != small {
			pSendMessage.Call(hwnd, wmSetIcon, iconSmall, small)
		}
		return 1
	}
}

// appIconWatch เริ่มครั้งเดียว: เช็กทุก 2 วิ (เบราว์เซอร์อาจตั้งไอคอนกลับตอนโหลดหน้าใหม่)
func appIconWatch() {
	appIconOnce.Do(func() {
		go func() {
			defer func() { recover() }()
			for {
				appIconFix()
				time.Sleep(2 * time.Second)
			}
		}()
	})
}

// ปิดหน้าต่าง RemoteDesk ที่เปิดค้างอยู่ (ใช้หลังอัปเดต: หน้าต่างเก่าปิดเอง แล้วค่อยเปิดหน้าต่างของเวอร์ชันใหม่)
var (
	pPostMessage = u32.NewProc("PostMessageW")
	appCloseCB   uintptr
)

func closeAppWindows() {
	if appCloseCB == 0 {
		appCloseCB = syscall.NewCallback(func(hwnd, _ uintptr) uintptr {
			cls := make([]uint16, 64)
			pGetClassName.Call(hwnd, uintptr(unsafe.Pointer(&cls[0])), 64)
			if syscall.UTF16ToString(cls) != "Chrome_WidgetWin_1" {
				return 1
			}
			tt := make([]uint16, 128)
			pGetWindowText.Call(hwnd, uintptr(unsafe.Pointer(&tt[0])), 128)
			if syscall.UTF16ToString(tt) == "RemoteDesk" {
				pPostMessage.Call(hwnd, 0x0010, 0, 0) // WM_CLOSE
			}
			return 1
		})
	}
	pEnumWindows.Call(appCloseCB, 0)
}
