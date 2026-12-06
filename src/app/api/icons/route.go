package route

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type iconItem struct {
	ID         string `json:"id"`
	Prefix     string `json:"prefix"`
	Name       string `json:"name"`
	SvgURL     string `json:"svgUrl"`
	Collection string `json:"collection,omitempty"`
}

type iconsResponse struct {
	Icons  []iconItem `json:"icons"`
	Source string     `json:"source"`
	Total  int        `json:"total"`
	Error  string     `json:"error,omitempty"`
}

var iconHTTP = &http.Client{Timeout: 12 * time.Second}

var fallbackIcons = []iconItem{
	{ID: "lucide:star", Prefix: "lucide", Name: "star", SvgURL: "https://api.iconify.design/lucide/star.svg", Collection: "Lucide"},
	{ID: "lucide:heart", Prefix: "lucide", Name: "heart", SvgURL: "https://api.iconify.design/lucide/heart.svg", Collection: "Lucide"},
	{ID: "lucide:sparkles", Prefix: "lucide", Name: "sparkles", SvgURL: "https://api.iconify.design/lucide/sparkles.svg", Collection: "Lucide"},
	{ID: "lucide:image", Prefix: "lucide", Name: "image", SvgURL: "https://api.iconify.design/lucide/image.svg", Collection: "Lucide"},
	{ID: "lucide:type", Prefix: "lucide", Name: "type", SvgURL: "https://api.iconify.design/lucide/type.svg", Collection: "Lucide"},
	{ID: "lucide:layers", Prefix: "lucide", Name: "layers", SvgURL: "https://api.iconify.design/lucide/layers.svg", Collection: "Lucide"},
	{ID: "lucide:palette", Prefix: "lucide", Name: "palette", SvgURL: "https://api.iconify.design/lucide/palette.svg", Collection: "Lucide"},
	{ID: "lucide:wand-sparkles", Prefix: "lucide", Name: "wand-sparkles", SvgURL: "https://api.iconify.design/lucide/wand-sparkles.svg", Collection: "Lucide"},
	{ID: "mdi:home", Prefix: "mdi", Name: "home", SvgURL: "https://api.iconify.design/mdi/home.svg", Collection: "Material Design Icons"},
	{ID: "mdi:check-circle", Prefix: "mdi", Name: "check-circle", SvgURL: "https://api.iconify.design/mdi/check-circle.svg", Collection: "Material Design Icons"},
	{ID: "ph:lightning-fill", Prefix: "ph", Name: "lightning-fill", SvgURL: "https://api.iconify.design/ph/lightning-fill.svg", Collection: "Phosphor"},
	{ID: "ph:camera-fill", Prefix: "ph", Name: "camera-fill", SvgURL: "https://api.iconify.design/ph/camera-fill.svg", Collection: "Phosphor"},
}

func writeIconsJSON(w http.ResponseWriter, status int, payload iconsResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func filterFallback(query string) []iconItem {
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		return fallbackIcons
	}
	out := make([]iconItem, 0, len(fallbackIcons))
	for _, icon := range fallbackIcons {
		if strings.Contains(strings.ToLower(icon.ID), q) ||
			strings.Contains(strings.ToLower(icon.Name), q) ||
			strings.Contains(strings.ToLower(icon.Collection), q) {
			out = append(out, icon)
		}
	}
	return out
}

func fetchIconify(query, prefix string, limit int) (iconsResponse, bool) {
	q := strings.TrimSpace(query)
	if q == "" {
		q = "design"
	}
	if limit < 32 {
		limit = 32
	}
	if limit > 96 {
		limit = 96
	}

	u := fmt.Sprintf("https://api.iconify.design/search?query=%s&limit=%d", url.QueryEscape(q), limit)
	if prefix != "" {
		u += "&prefix=" + url.QueryEscape(prefix)
	}

	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return iconsResponse{}, false
	}
	req.Header.Set("Accept", "application/json")

	res, err := iconHTTP.Do(req)
	if err != nil {
		return iconsResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return iconsResponse{}, false
	}

	var data struct {
		Icons       []string `json:"icons"`
		Total       int      `json:"total"`
		Collections map[string]struct {
			Name string `json:"name"`
		} `json:"collections"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return iconsResponse{}, false
	}

	color := "f4f4f7"
	icons := make([]iconItem, 0, len(data.Icons))
	for _, id := range data.Icons {
		parts := strings.SplitN(id, ":", 2)
		if len(parts) != 2 {
			continue
		}
		pfx, name := parts[0], parts[1]
		collection := ""
		if info, ok := data.Collections[pfx]; ok {
			collection = info.Name
		}
		icons = append(icons, iconItem{
			ID:         id,
			Prefix:     pfx,
			Name:       name,
			SvgURL:     fmt.Sprintf("https://api.iconify.design/%s/%s.svg?color=%%23%s", pfx, name, color),
			Collection: collection,
		})
	}

	return iconsResponse{
		Icons:  icons,
		Source: "iconify",
		Total:  data.Total,
	}, true
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	query, err := apikit.QueryString(r, "q", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}
	prefix, err := apikit.QueryString(r, "prefix", 32)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_prefix", err.Error(), nil)
		return
	}
	if prefix != "" {
		for _, c := range prefix {
			ok := (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-'
			if !ok {
				apikit.WriteError(w, http.StatusBadRequest, "invalid_prefix",
					"prefix may only contain a-z, 0-9, and -", nil)
				return
			}
		}
	}
	limit, err := apikit.QueryInt(r, "limit", 48, 1, 96)
	if err != nil {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_limit", err.Error(), nil)
			return
		}
		limit = apikit.QueryIntClamp(r, "limit", 48, 1, 96)
	}

	if payload, ok := fetchIconify(query, prefix, limit); ok {
		writeIconsJSON(w, http.StatusOK, payload, "public, s-maxage=1800, stale-while-revalidate=86400")
		return
	}

	icons := filterFallback(query)
	writeIconsJSON(w, http.StatusOK, iconsResponse{
		Icons:  icons,
		Source: "fallback",
		Total:  len(icons),
	}, "public, s-maxage=300")
}
