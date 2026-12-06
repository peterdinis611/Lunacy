package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	palettes "github.com/peterdinis/lunacy/src/app/api/palettes"
)

func TestPalettesGET_FilterTag(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/palettes?tag=dark&perPage=5", nil)
	rr := httptest.NewRecorder()
	palettes.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d", rr.Code)
	}
	var payload struct {
		Palettes []struct {
			ID   string   `json:"id"`
			Tags []string `json:"tags"`
		} `json:"palettes"`
		Total int `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Total == 0 || len(payload.Palettes) == 0 {
		t.Fatal("expected dark palettes")
	}
}

func TestPalettesGET_InvalidPage(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/palettes?page=0", nil)
	rr := httptest.NewRecorder()
	palettes.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}
