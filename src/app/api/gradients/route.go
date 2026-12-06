package route

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type gradientItem struct {
	ID     string   `json:"id"`
	Name   string   `json:"name"`
	Colors []string `json:"colors"`
	CSS    string   `json:"css"`
	Fill   string   `json:"fill"`
}

type gradientsResponse struct {
	Gradients []gradientItem `json:"gradients"`
	Source    string         `json:"source"`
	Total     int            `json:"total"`
	Error     string         `json:"error,omitempty"`
}

var gradientsHTTP = &http.Client{Timeout: 12 * time.Second}

var fallbackGradients = []gradientItem{
	{
		ID:     "bloody-mary",
		Name:   "Bloody Mary",
		Colors: []string{"#FF512F", "#DD2476"},
		CSS:    "linear-gradient(135deg, #FF512F 0%, #DD2476 100%)",
		Fill:   "#FF512F",
	},
	{
		ID:     "mango-pulp",
		Name:   "Mango Pulp",
		Colors: []string{"#F09819", "#EDDE5D"},
		CSS:    "linear-gradient(135deg, #F09819 0%, #EDDE5D 100%)",
		Fill:   "#F09819",
	},
	{
		ID:     "aqua-marine",
		Name:   "Aqua Marine",
		Colors: []string{"#1A2980", "#26D0CE"},
		CSS:    "linear-gradient(135deg, #1A2980 0%, #26D0CE 100%)",
		Fill:   "#1A2980",
	},
	{
		ID:     "purple-bliss",
		Name:   "Purple Bliss",
		Colors: []string{"#360033", "#0b8793"},
		CSS:    "linear-gradient(135deg, #360033 0%, #0b8793 100%)",
		Fill:   "#360033",
	},
	{
		ID:     "sunrise",
		Name:   "Sunrise",
		Colors: []string{"#FF512F", "#F09819"},
		CSS:    "linear-gradient(135deg, #FF512F 0%, #F09819 100%)",
		Fill:   "#FF512F",
	},
	{
		ID:     "green-beach",
		Name:   "Green Beach",
		Colors: []string{"#02AAB0", "#00CDAC"},
		CSS:    "linear-gradient(135deg, #02AAB0 0%, #00CDAC 100%)",
		Fill:   "#02AAB0",
	},
	{
		ID:     "inky-black",
		Name:   "Inky Black",
		Colors: []string{"#232526", "#414345"},
		CSS:    "linear-gradient(135deg, #232526 0%, #414345 100%)",
		Fill:   "#232526",
	},
	{
		ID:     "pinky",
		Name:   "Pinky",
		Colors: []string{"#DD5E89", "#F7BB97"},
		CSS:    "linear-gradient(135deg, #DD5E89 0%, #F7BB97 100%)",
		Fill:   "#DD5E89",
	},
}

func writeGradientsJSON(w http.ResponseWriter, status int, payload gradientsResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func slugify(name string) string {
	s := strings.ToLower(strings.TrimSpace(name))
	s = strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			return r
		}
		if r == ' ' || r == '-' || r == '_' {
			return '-'
		}
		return -1
	}, s)
	for strings.Contains(s, "--") {
		s = strings.ReplaceAll(s, "--", "-")
	}
	return strings.Trim(s, "-")
}

func buildCSS(colors []string) string {
	if len(colors) == 0 {
		return "linear-gradient(135deg, #111111 0%, #333333 100%)"
	}
	if len(colors) == 1 {
		return fmt.Sprintf("linear-gradient(135deg, %s 0%%, %s 100%%)", colors[0], colors[0])
	}
	parts := make([]string, 0, len(colors))
	denom := float64(len(colors) - 1)
	for i, c := range colors {
		pct := 0.0
		if denom > 0 {
			pct = (float64(i) / denom) * 100
		}
		parts = append(parts, fmt.Sprintf("%s %.0f%%", c, pct))
	}
	return "linear-gradient(135deg, " + strings.Join(parts, ", ") + ")"
}

func fetchUIGradients() ([]gradientItem, bool) {
	req, err := http.NewRequest(
		http.MethodGet,
		"https://raw.githubusercontent.com/Ghosh/uiGradients/master/gradients.json",
		nil,
	)
	if err != nil {
		return nil, false
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "lunacy-editor/1.0")

	res, err := gradientsHTTP.Do(req)
	if err != nil {
		return nil, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, false
	}

	var rows []struct {
		Name   string   `json:"name"`
		Colors []string `json:"colors"`
	}
	if err := json.NewDecoder(res.Body).Decode(&rows); err != nil {
		return nil, false
	}
	if len(rows) == 0 {
		return nil, false
	}

	items := make([]gradientItem, 0, len(rows))
	for _, row := range rows {
		if row.Name == "" || len(row.Colors) == 0 {
			continue
		}
		fill := row.Colors[0]
		items = append(items, gradientItem{
			ID:     slugify(row.Name),
			Name:   row.Name,
			Colors: row.Colors,
			CSS:    buildCSS(row.Colors),
			Fill:   fill,
		})
	}
	return items, len(items) > 0
}

func filterGradients(items []gradientItem, q string, limit int) []gradientItem {
	q = strings.ToLower(strings.TrimSpace(q))
	out := make([]gradientItem, 0, limit)
	for _, item := range items {
		if q != "" && !strings.Contains(strings.ToLower(item.Name), q) {
			continue
		}
		out = append(out, item)
		if len(out) >= limit {
			break
		}
	}
	return out
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	q, err := apikit.QueryString(r, "q", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}
	limit, err := apikit.QueryInt(r, "limit", 48, 8, 120)
	if err != nil {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_limit", err.Error(), nil)
			return
		}
		limit = apikit.QueryIntClamp(r, "limit", 48, 8, 120)
	}

	source := "uigradients"
	all, ok := fetchUIGradients()
	if !ok {
		all = fallbackGradients
		source = "fallback"
	}

	filtered := filterGradients(all, q, limit)
	if len(filtered) == 0 && q != "" {
		filtered = filterGradients(all, "", limit)
	}

	writeGradientsJSON(w, http.StatusOK, gradientsResponse{
		Gradients: filtered,
		Source:    source,
		Total:     len(all),
	}, "public, s-maxage=86400, stale-while-revalidate=604800")
}
