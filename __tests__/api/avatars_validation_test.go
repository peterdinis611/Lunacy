package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	avatars "github.com/peterdinis/lunacy/src/app/api/avatars"
)

func TestAvatarsGET_StrictInvalidStyle(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/avatars?style=nope&strict=1", nil)
	rr := httptest.NewRecorder()
	avatars.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}

func TestAvatarsGET_MethodNotAllowed(t *testing.T) {
	req := httptest.NewRequest(http.MethodPut, "/api/avatars", nil)
	rr := httptest.NewRecorder()
	avatars.GET(rr, req)
	if rr.Code != http.StatusMethodNotAllowed {
		t.Fatalf("status = %d, want 405", rr.Code)
	}
	var payload struct {
		Code string `json:"code"`
	}
	_ = json.Unmarshal(rr.Body.Bytes(), &payload)
	if payload.Code != "method_not_allowed" {
		t.Fatalf("code = %q", payload.Code)
	}
}
