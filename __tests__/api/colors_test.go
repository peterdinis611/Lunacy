package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	colors "github.com/peterdinis/lunacy/src/app/api/colors"
)

func TestColorsGET_LocalHarmony(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/colors?hex=e85d04", nil)
	rr := httptest.NewRecorder()
	colors.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rr.Code)
	}
	if ct := rr.Header().Get("Content-Type"); ct == "" {
		t.Fatal("missing Content-Type")
	}

	var payload struct {
		Seed      string `json:"seed"`
		Source    string `json:"source"`
		Harmonies []struct {
			Mode   string `json:"mode"`
			Colors []struct {
				Hex string `json:"hex"`
			} `json:"colors"`
		} `json:"harmonies"`
		Contrast map[string]string `json:"contrast"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Seed != "#E85D04" {
		t.Fatalf("seed = %q, want #E85D04", payload.Seed)
	}
	if payload.Source != "local" {
		t.Fatalf("source = %q, want local", payload.Source)
	}
	if len(payload.Harmonies) == 0 {
		t.Fatal("expected harmonies")
	}
	if payload.Contrast["ratioOnWhite"] == "" {
		t.Fatal("expected contrast ratios")
	}
}

func TestColorsGET_InvalidHexFallsBack(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/colors?hex=zz", nil)
	rr := httptest.NewRecorder()
	colors.GET(rr, req)

	var payload struct {
		Seed string `json:"seed"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Seed != "#E85D04" {
		t.Fatalf("seed = %q, want default #E85D04", payload.Seed)
	}
}

func TestColorsGET_ShortHexExpands(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/colors?hex=f0a", nil)
	rr := httptest.NewRecorder()
	colors.GET(rr, req)

	var payload struct {
		Seed string `json:"seed"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Seed != "#FF00AA" {
		t.Fatalf("seed = %q, want #FF00AA", payload.Seed)
	}
}
