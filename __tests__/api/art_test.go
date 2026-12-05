package api_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	art "github.com/peterdinis/lunacy/src/app/api/art"
)

func TestArtGET_RespondsForSources(t *testing.T) {
	sources := []string{"aic", "met", "cma"}
	for _, source := range sources {
		t.Run(source, func(t *testing.T) {
			req := httptest.NewRequest(
				http.MethodGet,
				"/api/art?q=landscape&source="+source+"&limit=4",
				nil,
			)
			rr := httptest.NewRecorder()
			art.GET(rr, req)

			if rr.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200", rr.Code)
			}

			var payload struct {
				Items []struct {
					ID       string `json:"id"`
					Src      string `json:"src"`
					Provider string `json:"provider"`
				} `json:"items"`
				Source string `json:"source"`
				Error  string `json:"error"`
			}
			if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
				t.Fatalf("decode: %v", err)
			}
			if payload.Source == "none" && payload.Error == "" {
				t.Fatal("none source should include error")
			}
			for _, item := range payload.Items {
				if item.Src == "" || item.ID == "" {
					t.Fatalf("incomplete art item: %+v", item)
				}
			}
		})
	}
}
