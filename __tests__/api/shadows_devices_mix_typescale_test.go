package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	devices "github.com/peterdinis/lunacy/src/app/api/devices"
	mix "github.com/peterdinis/lunacy/src/app/api/mix"
	shadows "github.com/peterdinis/lunacy/src/app/api/shadows"
	typescale "github.com/peterdinis/lunacy/src/app/api/type-scale"
)

func TestShadowsGET(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/shadows?id=md&color=ff3270", nil)
	rr := httptest.NewRecorder()
	shadows.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Shadows []struct {
			ID  string `json:"id"`
			CSS string `json:"css"`
		} `json:"shadows"`
		Color string `json:"color"`
		Total int    `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Total != 1 || payload.Shadows[0].ID != "md" || payload.Shadows[0].CSS == "" {
		t.Fatalf("unexpected: %+v", payload)
	}
	if payload.Color != "#FF3270" {
		t.Fatalf("color = %s", payload.Color)
	}
}

func TestShadowsGET_InvalidHex(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/shadows?color=zzzzzz", nil)
	rr := httptest.NewRecorder()
	shadows.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}

func TestDevicesGET_Category(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/devices?category=phone", nil)
	rr := httptest.NewRecorder()
	devices.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d", rr.Code)
	}
	var payload struct {
		Devices []struct {
			Category string `json:"category"`
			W        int    `json:"w"`
		} `json:"devices"`
		Total int `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Total == 0 {
		t.Fatal("expected phone devices")
	}
	for _, d := range payload.Devices {
		if d.Category != "phone" || d.W <= 0 {
			t.Fatalf("bad device: %+v", d)
		}
	}
}

func TestDevicesGET_InvalidCategory(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/devices?category=toaster", nil)
	rr := httptest.NewRecorder()
	devices.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}

func TestMixGET(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/mix?a=000000&b=ffffff&t=0.5&steps=5", nil)
	rr := httptest.NewRecorder()
	mix.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Result string `json:"result"`
		Ramp   []struct {
			Hex string `json:"hex"`
		} `json:"ramp"`
		Steps int `json:"steps"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Steps != 5 || len(payload.Ramp) != 5 {
		t.Fatalf("unexpected ramp: %+v", payload)
	}
	if payload.Result != "#808080" {
		t.Fatalf("mid mix = %s, want #808080", payload.Result)
	}
}

func TestMixGET_InvalidT(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/mix?a=111111&b=222222&t=2", nil)
	rr := httptest.NewRecorder()
	mix.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}

func TestTypeScaleGET(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/type-scale?base=16&ratio=major-third&steps=6", nil)
	rr := httptest.NewRecorder()
	typescale.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Base      float64 `json:"base"`
		RatioName string  `json:"ratioName"`
		Steps     []struct {
			Name   string  `json:"name"`
			SizePx float64 `json:"sizePx"`
		} `json:"steps"`
		Total int `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Total != 6 || payload.RatioName != "major-third" || payload.Base != 16 {
		t.Fatalf("unexpected: %+v", payload)
	}
	if payload.Steps[0].SizePx <= 0 {
		t.Fatal("expected positive sizes")
	}
}

func TestTypeScaleGET_CustomMissingValue(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/type-scale?ratio=custom", nil)
	rr := httptest.NewRecorder()
	typescale.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}
