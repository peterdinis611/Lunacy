package route

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type patternItem struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Kind        string `json:"kind"`
	CSS         string `json:"css"`
	PreviewCSS  string `json:"previewCss"`
	Description string `json:"description"`
}

type patternsResponse struct {
	Patterns []patternItem `json:"patterns"`
	Source   string        `json:"source"`
	Total    int           `json:"total"`
	Color    string        `json:"color"`
	Size     int           `json:"size"`
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	colorRaw, err := apikit.QueryString(r, "color", 16)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_color", err.Error(), nil)
		return
	}
	color := "rgba(255,255,255,0.08)"
	if colorRaw != "" {
		if hex, ok := apikit.NormalizeHex(colorRaw); ok {
			color = hex
		} else if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_color",
				"color must be a valid hex value", nil)
			return
		}
	}

	size, err := apikit.QueryInt(r, "size", 24, 4, 128)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_size", err.Error(), nil)
		return
	}
	kind, err := apikit.QueryEnum(r, "kind", "", []string{"grid", "dots", "stripes", "diagonal", "checkers", "noise"})
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_kind", err.Error(), nil)
		return
	}
	q, _ := apikit.QueryString(r, "q", 48)
	limit, err := apikit.QueryInt(r, "limit", 12, 1, 24)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_limit", err.Error(), nil)
		return
	}

	half := size / 2
	all := []patternItem{
		{
			ID: "grid", Name: "Grid", Kind: "grid",
			Description: "Subtle canvas grid",
			CSS: fmt.Sprintf(
				"linear-gradient(to right, %s 1px, transparent 1px), linear-gradient(to bottom, %s 1px, transparent 1px)",
				color, color,
			),
			PreviewCSS: fmt.Sprintf("background-size: %dpx %dpx", size, size),
		},
		{
			ID: "dots", Name: "Dots", Kind: "dots",
			Description: "Polka-dot texture",
			CSS: fmt.Sprintf(
				"radial-gradient(circle, %s 1px, transparent 1px)",
				color,
			),
			PreviewCSS: fmt.Sprintf("background-size: %dpx %dpx", size, size),
		},
		{
			ID: "stripes", Name: "Stripes", Kind: "stripes",
			Description: "Vertical stripes",
			CSS: fmt.Sprintf(
				"repeating-linear-gradient(90deg, %s 0 %dpx, transparent %dpx %dpx)",
				color, half/2+1, half/2+1, size,
			),
			PreviewCSS: "background-size: auto",
		},
		{
			ID: "diagonal", Name: "Diagonal", Kind: "diagonal",
			Description: "Diagonal hatch",
			CSS: fmt.Sprintf(
				"repeating-linear-gradient(45deg, %s 0 1px, transparent 1px %dpx)",
				color, size,
			),
			PreviewCSS: "background-size: auto",
		},
		{
			ID: "checkers", Name: "Checkers", Kind: "checkers",
			Description: "Checkerboard",
			CSS: fmt.Sprintf(
				"linear-gradient(45deg, %s 25%%, transparent 25%%), linear-gradient(-45deg, %s 25%%, transparent 25%%), linear-gradient(45deg, transparent 75%%, %s 75%%), linear-gradient(-45deg, transparent 75%%, %s 75%%)",
				color, color, color, color,
			),
			PreviewCSS: fmt.Sprintf(
				"background-size: %dpx %dpx; background-position: 0 0, 0 %dpx, %dpx -%dpx, -%dpx 0",
				size, size, half, half, half, half,
			),
		},
		{
			ID: "noise", Name: "Noise veil", Kind: "noise",
			Description: "Soft noise overlay hint (CSS approximation)",
			CSS: fmt.Sprintf(
				"radial-gradient(circle at 20%% 20%%, %s 0 1px, transparent 1px), radial-gradient(circle at 80%% 40%%, %s 0 1px, transparent 1px), radial-gradient(circle at 40%% 80%%, %s 0 1px, transparent 1px)",
				color, color, color,
			),
			PreviewCSS: fmt.Sprintf("background-size: %dpx %dpx, %dpx %dpx, %dpx %dpx", size, size, size+7, size+7, size+13, size+13),
		},
	}

	out := make([]patternItem, 0, len(all))
	needle := strings.ToLower(q)
	for _, p := range all {
		if kind != "" && p.Kind != kind {
			continue
		}
		if needle != "" {
			hay := strings.ToLower(p.Name + " " + p.Kind + " " + p.Description)
			if !strings.Contains(hay, needle) {
				continue
			}
		}
		out = append(out, p)
	}
	if len(out) > limit {
		out = out[:limit]
	}

	apikit.WriteJSON(w, http.StatusOK, patternsResponse{
		Patterns: out,
		Source:   "catalog",
		Total:    len(out),
		Color:    color,
		Size:     size,
	}, "public, s-maxage=3600")
}
