package apikit

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestClientIP_IgnoresSpoofedForwardedForOnPublicPeer(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	req.RemoteAddr = "203.0.113.9:4444"
	req.Header.Set("X-Forwarded-For", "1.2.3.4, 8.8.8.8")
	if got := ClientIP(req); got != "203.0.113.9" {
		t.Fatalf("ClientIP = %q, want connection peer", got)
	}
}

func TestClientIP_UsesRightmostHopBehindLocalProxy(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	req.RemoteAddr = "127.0.0.1:9"
	req.Header.Set("X-Forwarded-For", "1.2.3.4, 198.51.100.20")
	if got := ClientIP(req); got != "198.51.100.20" {
		t.Fatalf("ClientIP = %q, want rightmost hop", got)
	}
}
