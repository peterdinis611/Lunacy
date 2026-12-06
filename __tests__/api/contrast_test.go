package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	contrast "github.com/peterdinis/lunacy/src/app/api/contrast"
)

func TestContrastGET_Valid(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/contrast?fg=111111&bg=ffffff", nil)
	rr := httptest.NewRecorder()
	contrast.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Ratio float64 `json:"ratio"`
		AA    struct {
			Normal bool `json:"normal"`
		} `json:"aa"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Ratio < 15 {
		t.Fatalf("ratio = %v, expected high contrast", payload.Ratio)
	}
	if !payload.AA.Normal {
		t.Fatal("expected AA normal pass")
	}
}

func TestContrastGET_InvalidHex(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/contrast?fg=zz&bg=ffffff", nil)
	rr := httptest.NewRecorder()
	contrast.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}
