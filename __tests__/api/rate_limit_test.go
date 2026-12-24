package api_test

import (
	"net/http"
	"net/http/httptest"
	"testing"

	health "github.com/peterdinis/lunacy/src/app/api/health"
)

func hitHealth(ip, forwarded string) int {
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	req.RemoteAddr = ip
	if forwarded != "" {
		req.Header.Set("X-Forwarded-For", forwarded)
	}
	rr := httptest.NewRecorder()
	health.GET(rr, req)
	return rr.Code
}

func TestPublicGET_IgnoresSpoofedForwardedForOnPublicPeer(t *testing.T) {
	peer := "203.0.113.41:4444"
	var last int
	for i := 0; i < 60; i++ {
		last = hitHealth(peer, "1.2.3.4")
		if last != http.StatusOK {
			t.Fatalf("warmup status = %d", last)
		}
	}
	if got := hitHealth(peer, "9.9.9.9"); got != http.StatusTooManyRequests {
		t.Fatalf("spoofed hop status = %d, want 429", got)
	}
	if got := hitHealth("203.0.113.42:4444", "9.9.9.9"); got != http.StatusOK {
		t.Fatalf("other peer status = %d, want 200", got)
	}
}

func TestPublicGET_UsesRightmostHopBehindLocalProxy(t *testing.T) {
	peer := "127.0.0.1:9"
	for i := 0; i < 60; i++ {
		if got := hitHealth(peer, "1.2.3.4, 198.51.100.88"); got != http.StatusOK {
			t.Fatalf("warmup status = %d", got)
		}
	}
	if got := hitHealth(peer, "8.8.8.8, 198.51.100.88"); got != http.StatusTooManyRequests {
		t.Fatalf("same rightmost hop status = %d, want 429", got)
	}
	if got := hitHealth(peer, "1.2.3.4, 198.51.100.89"); got != http.StatusOK {
		t.Fatalf("new rightmost hop status = %d, want 200", got)
	}
}

func TestPublicGET_RateLimited(t *testing.T) {
	var last int
	for i := 0; i < 61; i++ {
		last = hitHealth("198.51.100.77:1234", "")
	}
	if last != http.StatusTooManyRequests {
		t.Fatalf("status = %d, want 429", last)
	}
}
