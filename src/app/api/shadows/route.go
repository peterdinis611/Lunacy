package route

import (
	"fmt"
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type shadowItem struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Level       int     `json:"level"`
	CSS         string  `json:"css"`
	X           float64 `json:"x"`
	Y           float64 `json:"y"`
	Blur        float64 `json:"blur"`
	Spread      float64 `json:"spread"`
	Color       string  `json:"color"`
	Description string  `json:"description"`
}

type shadowsResponse struct {
	Shadows []shadowItem `json:"shadows"`
	Source  string       `json:"source"`
	Total   int          `json:"total"`
	Color   string       `json:"color"`
}

var catalog = []shadowItem{
	{ID: "none", Name: "None", Level: 0, X: 0, Y: 0, Blur: 0, Spread: 0, Description: "Flat — no elevation"},
	{ID: "xs", Name: "Extra small", Level: 1, X: 0, Y: 1, Blur: 2, Spread: 0, Description: "Hairline lift for chips"},
	{ID: "sm", Name: "Small", Level: 2, X: 0, Y: 2, Blur: 6, Spread: -1, Description: "Cards and inputs"},
	{ID: "md", Name: "Medium", Level: 3, X: 0, Y: 8, Blur: 18, Spread: -4, Description: "Floating panels"},
	{ID: "lg", Name: "Large", Level: 4, X: 0, Y: 16, Blur: 32, Spread: -8, Description: "Modals and popovers"},
	{ID: "xl", Name: "Extra large", Level: 5, X: 0, Y: 24, Blur: 48, Spread: -12, Description: "Dramatic studio depth"},
	{ID: "glow", Name: "Accent glow", Level: 3, X: 0, Y: 0, Blur: 28, Spread: 0, Description: "Soft neon halo"},
	{ID: "inset", Name: "Inset well", Level: 1, X: 0, Y: 2, Blur: 6, Spread: 0, Description: "Pressed / recessed UI"},
}

func hexToRGBA(hex string, alpha float64) string {
	h := strings.TrimPrefix(strings.ToUpper(hex), "#")
	if len(h) != 6 {
		return "rgba(0,0,0,0.35)"
	}
	var r, g, b int
	_, _ = fmt.Sscanf(h, "%02x%02x%02x", &r, &g, &b)
	if alpha < 0 {
		alpha = 0
	}
	if alpha > 1 {
		alpha = 1
	}
	return fmt.Sprintf("rgba(%d, %d, %d, %.2f)", r, g, b, alpha)
}

func withColor(item shadowItem, color string) shadowItem {
	item.Color = color
	if item.ID == "none" {
		item.Color = "transparent"
		item.CSS = "none"
		return item
	}
	alpha := 0.35
	if item.ID == "glow" {
		alpha = 0.45
	}
	rgba := hexToRGBA(color, alpha)
	prefix := ""
	if item.ID == "inset" {
		prefix = "inset "
	}
	item.CSS = fmt.Sprintf("%s%.0fpx %.0fpx %.0fpx %.0fpx %s",
		prefix, item.X, item.Y, item.Blur, item.Spread, rgba)
	return item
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
	if colorRaw == "" {
		colorRaw = "000000"
	}
	color, ok := apikit.NormalizeHex(colorRaw)
	if !ok {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_hex",
			"color must be #RGB or #RRGGBB", map[string]string{"color": colorRaw})
		return
	}

	level, err := apikit.QueryInt(r, "level", -1, -1, 5)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_level", err.Error(), nil)
		return
	}
	id, err := apikit.QueryString(r, "id", 32)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_id", err.Error(), nil)
		return
	}
	q, err := apikit.QueryString(r, "q", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}

	out := make([]shadowItem, 0, len(catalog))
	for _, item := range catalog {
		if id != "" && !strings.EqualFold(item.ID, id) {
			continue
		}
		if level >= 0 && item.Level != level {
			continue
		}
		if q != "" {
			hay := strings.ToLower(item.ID + " " + item.Name + " " + item.Description)
			if !strings.Contains(hay, strings.ToLower(q)) {
				continue
			}
		}
		out = append(out, withColor(item, color))
	}

	apikit.WriteJSON(w, http.StatusOK, shadowsResponse{
		Shadows: out,
		Source:  "local",
		Total:   len(out),
		Color:   color,
	}, "public, s-maxage=86400")
}
