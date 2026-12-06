package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	emoji "github.com/peterdinis/lunacy/src/app/api/emoji"
	lorem "github.com/peterdinis/lunacy/src/app/api/lorem"
	patterns "github.com/peterdinis/lunacy/src/app/api/patterns"
)

func TestPatternsGET(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/patterns?kind=grid&size=16", nil)
	rr := httptest.NewRecorder()
	patterns.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Patterns []struct {
			ID string `json:"id"`
		} `json:"patterns"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Patterns) != 1 || payload.Patterns[0].ID != "grid" {
		t.Fatalf("unexpected patterns: %+v", payload.Patterns)
	}
}

func TestPatternsGET_InvalidKind(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/patterns?kind=waves", nil)
	rr := httptest.NewRecorder()
	patterns.GET(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rr.Code)
	}
}

func TestLoremGET_Title(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/lorem?format=title&count=4&seed=demo", nil)
	rr := httptest.NewRecorder()
	lorem.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d", rr.Code)
	}
	var payload struct {
		Text   string `json:"text"`
		Format string `json:"format"`
		Words  int    `json:"words"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Format != "title" || payload.Words != 4 || payload.Text == "" {
		t.Fatalf("unexpected payload: %+v", payload)
	}
}

func TestEmojiGET_Search(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/emoji?q=design&limit=10", nil)
	rr := httptest.NewRecorder()
	emoji.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d", rr.Code)
	}
	var payload struct {
		Items []struct {
			Emoji string `json:"emoji"`
		} `json:"items"`
		Total int `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if payload.Total == 0 {
		t.Fatal("expected emoji hits for design")
	}
}
