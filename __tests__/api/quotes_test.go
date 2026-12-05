package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	quotes "github.com/peterdinis/lunacy/src/app/api/quotes"
)

func TestQuotesGET_ReturnsItems(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/quotes?limit=5", nil)
	rr := httptest.NewRecorder()
	quotes.GET(rr, req)

	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rr.Code)
	}

	var payload struct {
		Quotes []struct {
			ID     string `json:"id"`
			Text   string `json:"text"`
			Author string `json:"author"`
		} `json:"quotes"`
		Source string `json:"source"`
		Total  int    `json:"total"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Quotes) == 0 {
		t.Fatal("expected quotes")
	}
	if payload.Quotes[0].Text == "" || payload.Quotes[0].Author == "" {
		t.Fatalf("incomplete quote: %+v", payload.Quotes[0])
	}
	switch payload.Source {
	case "dummyjson", "zenquotes", "fallback":
	default:
		t.Fatalf("unexpected source %q", payload.Source)
	}
}

func TestQuotesGET_ClampsLimit(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/quotes?limit=999", nil)
	rr := httptest.NewRecorder()
	quotes.GET(rr, req)

	var payload struct {
		Quotes []json.RawMessage `json:"quotes"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(payload.Quotes) > 24 {
		t.Fatalf("got %d quotes, want <= 24", len(payload.Quotes))
	}
}
