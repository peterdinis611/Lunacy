package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	avatars "github.com/peterdinis/lunacy/src/app/api/avatars"
)

func TestAvatarsGET_SeededSet(t *testing.T) {
	req := httptest.NewRequest(
		http.MethodGet,
		"/api/avatars?style=bottts&seed=lunacy&count=3",
		nil,
	)
	rr := httptest.NewRecorder()
	avatars.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rr.Code)
	}

	var payload struct {
		Styles  []struct{ ID string `json:"id"` } `json:"styles"`
		Avatars []struct {
			ID    string `json:"id"`
			Style string `json:"style"`
			Seed  string `json:"seed"`
			Src   string `json:"src"`
		} `json:"avatars"`
		Source string `json:"source"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Source != "dicebear" {
		t.Fatalf("source = %q, want dicebear", payload.Source)
	}
	if len(payload.Avatars) != 3 {
		t.Fatalf("avatars = %d, want 3", len(payload.Avatars))
	}
	if len(payload.Styles) == 0 {
		t.Fatal("expected style catalog")
	}
	first := payload.Avatars[0]
	if first.Style != "bottts" || first.Seed != "lunacy" {
		t.Fatalf("unexpected first avatar: %+v", first)
	}
	if !strings.Contains(first.Src, "api.dicebear.com") {
		t.Fatalf("src = %q, want dicebear URL", first.Src)
	}
}

func TestAvatarsGET_InvalidStyleFallsBack(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/avatars?style=nope&count=1", nil)
	rr := httptest.NewRecorder()
	avatars.GET(rr, req)

	var payload struct {
		Avatars []struct {
			Style string `json:"style"`
		} `json:"avatars"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Avatars) != 1 || payload.Avatars[0].Style != "avataaars" {
		t.Fatalf("expected avataaars fallback, got %+v", payload.Avatars)
	}
}
