package route

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

const (
	maxBodyBytes = 512 << 10 // 512 KiB
	maxOps       = 1000
	rateWindow   = 10 * time.Second
	rateMax      = 40
)

var (
	rateMu   sync.Mutex
	rateHits = map[string][]time.Time{}
)

func allowCollabOps(r *http.Request) bool {
	ip := strings.TrimSpace(strings.Split(r.Header.Get("x-forwarded-for"), ",")[0])
	if ip == "" {
		ip = r.RemoteAddr
	}
	now := time.Now()
	cutoff := now.Add(-rateWindow)

	rateMu.Lock()
	defer rateMu.Unlock()
	recent := rateHits[ip][:0]
	for _, hit := range rateHits[ip] {
		if hit.After(cutoff) {
			recent = append(recent, hit)
		}
	}
	if len(recent) >= rateMax {
		rateHits[ip] = recent
		return false
	}
	rateHits[ip] = append(recent, now)
	return true
}

type opsRequest struct {
	Ops             []ShapeOp       `json:"ops"`
	BaseOps         []ShapeOp       `json:"baseOps"`
	Shapes          json.RawMessage `json:"shapes"`
	OpsSinceSnapshot int            `json:"opsSinceSnapshot"`
	IdleMs          int             `json:"idleMs"`
}

type opsResponse struct {
	Ok              bool             `json:"ok"`
	Ops             []ShapeOp        `json:"ops"`
	MergedOps       []ShapeOp        `json:"mergedOps"`
	Shapes          []map[string]any `json:"shapes,omitempty"`
	Clock           int              `json:"clock"`
	ShouldSnapshot  bool             `json:"shouldSnapshot"`
	Engine          string           `json:"engine"`
}

// POST /api/collab/ops
// Go compute bridge for collaboration: compact / merge / apply shape-level ops.
// Convex keeps presence, locks, auth, and durable file state.
func POST(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodPost) {
		return
	}
	if !allowCollabOps(r) {
		apikit.WriteError(w, http.StatusTooManyRequests, "rate_limited", "Too many collab requests", nil)
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	defer r.Body.Close()

	raw, err := io.ReadAll(r.Body)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "bad_body", "Could not read body", nil)
		return
	}
	var req opsRequest
	if err := json.Unmarshal(raw, &req); err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_json", "Body must be JSON", nil)
		return
	}
	if len(req.Ops) > maxOps || len(req.BaseOps) > maxOps {
		apikit.WriteError(w, http.StatusBadRequest, "too_many_ops", "At most 1000 ops per request", nil)
		return
	}

	compacted := CompactOps(req.Ops)
	merged := compacted
	if len(req.BaseOps) > 0 {
		merged = MergeOpLogs(req.BaseOps, compacted)
	}

	var shapes []map[string]any
	if len(req.Shapes) > 0 {
		base, err := shapesFromAny(req.Shapes)
		if err != nil {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_shapes", "shapes must be an array", nil)
			return
		}
		shapes = ApplyOps(base, merged)
	}

	apikit.WriteJSON(w, http.StatusOK, opsResponse{
		Ok:             true,
		Ops:            compacted,
		MergedOps:      merged,
		Shapes:         shapes,
		Clock:          NextClock(merged),
		ShouldSnapshot: ShouldSnapshot(req.OpsSinceSnapshot, req.IdleMs, 50, 10_000),
		Engine:         "go",
	}, "no-store")
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet, http.MethodHead) {
		return
	}
	apikit.WriteJSON(w, http.StatusOK, map[string]any{
		"ok":      true,
		"service": "collab-ops",
		"engine":  "go",
		"role":    "compute",
		"convex":  "realtime-source-of-truth",
		"ops":     []string{"compact", "merge", "apply", "snapshot-hint"},
	}, "public, max-age=60")
}
