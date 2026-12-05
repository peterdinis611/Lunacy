package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	gradients "github.com/peterdinis/lunacy/src/app/api/gradients"
)

func TestGradientsGET_ReturnsItems(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/gradients?limit=12", nil)
	rr := httptest.NewRecorder()
	gradients.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rr.Code)
	}

	var payload struct {
		Gradients []struct {
			ID     string   `json:"id"`
			Name   string   `json:"name"`
			Colors []string `json:"colors"`
			CSS    string   `json:"css"`
			Fill   string   `json:"fill"`
		} `json:"gradients"`
		Source string `json:"source"`
		Total  int    `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Gradients) == 0 {
		t.Fatal("expected gradients")
	}
	if payload.Source != "uigradients" && payload.Source != "fallback" {
		t.Fatalf("unexpected source %q", payload.Source)
	}
	first := payload.Gradients[0]
	if first.Name == "" || first.CSS == "" || first.Fill == "" || len(first.Colors) == 0 {
		t.Fatalf("incomplete gradient item: %+v", first)
	}
	if payload.Total < len(payload.Gradients) {
		t.Fatalf("total %d < returned %d", payload.Total, len(payload.Gradients))
	}
}

func TestGradientsGET_SearchFallsBackToCatalog(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/gradients?q=zzzz-no-match&limit=8", nil)
	rr := httptest.NewRecorder()
	gradients.GET(rr, req)

	var payload struct {
		Gradients []struct {
			Name string `json:"name"`
		} `json:"gradients"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Gradients) == 0 {
		t.Fatal("expected fallback catalog when search is empty")
	}
}
