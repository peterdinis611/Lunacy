package api_test

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	collabops "github.com/peterdinis/lunacy/src/app/api/collab/ops"
)

func TestCollabOpsGET(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/collab/ops", nil)
	rr := httptest.NewRecorder()
	collabops.GET(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
}

func TestCollabOpsPOST_CompactAndApply(t *testing.T) {
	body := map[string]any{
		"ops": []map[string]any{
			{"type": "upsert", "shapeId": "a", "patch": map[string]any{"x": 1}, "clock": 1, "actor": "u1"},
			{"type": "upsert", "shapeId": "a", "patch": map[string]any{"x": 9}, "clock": 2, "actor": "u1"},
			{"type": "upsert", "shapeId": "b", "patch": map[string]any{"y": 3}, "clock": 1, "actor": "u2"},
		},
		"shapes": []map[string]any{
			{"id": "a", "x": 0},
		},
		"opsSinceSnapshot": 50,
		"idleMs":           0,
	}
	raw, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, "/api/collab/ops", bytes.NewReader(raw))
	rr := httptest.NewRecorder()
	collabops.POST(rr, req)
	if rr.Code != http.StatusOK {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
	var payload struct {
		Ok             bool             `json:"ok"`
		Ops            []map[string]any `json:"ops"`
		Shapes         []map[string]any `json:"shapes"`
		Clock          int              `json:"clock"`
		ShouldSnapshot bool             `json:"shouldSnapshot"`
		Engine         string           `json:"engine"`
	}
	if err := json.Unmarshal(rr.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if !payload.Ok || payload.Engine != "go" {
		t.Fatalf("unexpected payload: %+v", payload)
	}
	if len(payload.Ops) != 2 {
		t.Fatalf("compacted ops = %d, want 2", len(payload.Ops))
	}
	if payload.Clock != 2 {
		t.Fatalf("clock = %d, want 2", payload.Clock)
	}
	if !payload.ShouldSnapshot {
		t.Fatal("expected shouldSnapshot true at 50 ops")
	}
	foundA := false
	for _, s := range payload.Shapes {
		if s["id"] == "a" {
			foundA = true
			if s["x"] != float64(9) {
				t.Fatalf("shape a.x = %v, want 9", s["x"])
			}
		}
	}
	if !foundA {
		t.Fatalf("missing shape a in %v", payload.Shapes)
	}
}

func TestCollabOpsPOST_RejectsTooManyOps(t *testing.T) {
	ops := make([]map[string]any, 1001)
	for i := range ops {
		ops[i] = map[string]any{"type": "upsert", "shapeId": "a", "clock": i, "actor": "u1"}
	}
	raw, _ := json.Marshal(map[string]any{"ops": ops})
	req := httptest.NewRequest(http.MethodPost, "/api/collab/ops", bytes.NewReader(raw))
	req.RemoteAddr = "203.0.113.9:1234"
	rr := httptest.NewRecorder()
	collabops.POST(rr, req)
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("status = %d body=%s", rr.Code, rr.Body.String())
	}
}
