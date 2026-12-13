package route

import (
	"encoding/json"
	"sort"
	"strings"
)

// Shape-level ops — mirrors src/lib/crdt/shape-ops.ts (Go side of the hybrid).
// Convex remains the realtime source of truth; this package validates/compacts/applies.

type ShapeOp struct {
	Type    string         `json:"type"`
	ShapeID string         `json:"shapeId"`
	Patch   map[string]any `json:"patch,omitempty"`
	Index   *int           `json:"index,omitempty"`
	Clock   int            `json:"clock"`
	Actor   string         `json:"actor"`
}

func opKey(op ShapeOp) string {
	return op.ShapeID + ":" + op.Type
}

func compareOps(a, b ShapeOp) int {
	if a.Clock != b.Clock {
		return a.Clock - b.Clock
	}
	return strings.Compare(a.Actor, b.Actor)
}

func CompactOps(ops []ShapeOp) []ShapeOp {
	best := make(map[string]ShapeOp, len(ops))
	for _, op := range ops {
		key := opKey(op)
		prev, ok := best[key]
		if !ok || compareOps(op, prev) >= 0 {
			best[key] = op
		}
	}
	out := make([]ShapeOp, 0, len(best))
	for _, op := range best {
		out = append(out, op)
	}
	sort.Slice(out, func(i, j int) bool {
		return compareOps(out[i], out[j]) < 0
	})
	return out
}

func MergeOpLogs(a, b []ShapeOp) []ShapeOp {
	return CompactOps(append(append([]ShapeOp{}, a...), b...))
}

func NextClock(ops []ShapeOp) int {
	max := 0
	for _, op := range ops {
		if op.Clock > max {
			max = op.Clock
		}
	}
	return max
}

func ShouldSnapshot(opsSince int, idleMs int, everyOps int, idleThresholdMs int) bool {
	if everyOps <= 0 {
		everyOps = 50
	}
	if idleThresholdMs <= 0 {
		idleThresholdMs = 10_000
	}
	return opsSince >= everyOps || idleMs >= idleThresholdMs
}

func ApplyOps(remote []map[string]any, ops []ShapeOp) []map[string]any {
	byID := make(map[string]map[string]any)
	order := make([]string, 0)
	for _, s := range remote {
		id, _ := s["id"].(string)
		if id == "" {
			continue
		}
		cp := cloneMap(s)
		byID[id] = cp
		order = append(order, id)
	}
	deleted := map[string]bool{}
	orderHints := map[string]int{}

	for _, op := range CompactOps(ops) {
		switch op.Type {
		case "delete":
			deleted[op.ShapeID] = true
			delete(byID, op.ShapeID)
		case "upsert":
			deleted[op.ShapeID] = false
			prev, ok := byID[op.ShapeID]
			if !ok {
				prev = map[string]any{"id": op.ShapeID}
				order = append(order, op.ShapeID)
			}
			next := cloneMap(prev)
			for k, v := range op.Patch {
				next[k] = v
			}
			next["id"] = op.ShapeID
			byID[op.ShapeID] = next
		case "reorder":
			if op.Index != nil {
				orderHints[op.ShapeID] = *op.Index
			}
		}
	}

	merged := make([]map[string]any, 0, len(byID))
	seen := map[string]bool{}
	for _, id := range order {
		if deleted[id] || seen[id] {
			continue
		}
		if s, ok := byID[id]; ok {
			merged = append(merged, s)
			seen[id] = true
		}
	}
	for id, s := range byID {
		if deleted[id] || seen[id] {
			continue
		}
		merged = append(merged, s)
	}

	if len(orderHints) > 0 {
		type pair struct {
			s map[string]any
			i int
		}
		pairs := make([]pair, len(merged))
		for i, s := range merged {
			id, _ := s["id"].(string)
			idx := i
			if h, ok := orderHints[id]; ok {
				idx = h
			}
			pairs[i] = pair{s: s, i: idx}
		}
		sort.SliceStable(pairs, func(i, j int) bool {
			return pairs[i].i < pairs[j].i
		})
		for i, p := range pairs {
			merged[i] = p.s
		}
	}
	return merged
}

func cloneMap(in map[string]any) map[string]any {
	out := make(map[string]any, len(in))
	for k, v := range in {
		out[k] = v
	}
	return out
}

func shapesFromAny(raw json.RawMessage) ([]map[string]any, error) {
	if len(raw) == 0 || string(raw) == "null" {
		return nil, nil
	}
	var list []map[string]any
	if err := json.Unmarshal(raw, &list); err != nil {
		return nil, err
	}
	return list, nil
}
