//go:build !windows

package main

import "os"

func isAdmin() bool                      { return os.Geteuid() == 0 || os.Getenv("REMOTEDESK_FAKE_ADMIN") != "" }
func relaunchAsAdmin(params string) bool { return false }
