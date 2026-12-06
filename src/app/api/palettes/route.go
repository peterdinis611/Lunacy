package route

import (
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type paletteItem struct {
	ID     string   `json:"id"`
	Name   string   `json:"name"`
	Tags   []string `json:"tags"`
	Colors []string `json:"colors"`
}

type palettesResponse struct {
	Palettes []paletteItem `json:"palettes"`
	Source   string        `json:"source"`
	Total    int           `json:"total"`
	Page     int           `json:"page"`
	PerPage  int           `json:"perPage"`
}

var catalog = []paletteItem{
	{ID: "lunacy-studio", Name: "Lunacy Studio", Tags: []string{"brand", "dark", "editor"}, Colors: []string{"#0C0C10", "#14141A", "#FF3270", "#31EFB8", "#F5C518"}},
	{ID: "poster-night", Name: "Poster Night", Tags: []string{"poster", "dark", "event"}, Colors: []string{"#1A1025", "#2B1038", "#FF3270", "#F4F4F7", "#F5C518"}},
	{ID: "editorial-ink", Name: "Editorial Ink", Tags: []string{"editorial", "print"}, Colors: []string{"#111111", "#F7F3EA", "#C45C26", "#2F5D50", "#8A8A8A"}},
	{ID: "soft-pastel", Name: "Soft Pastel", Tags: []string{"pastel", "light"}, Colors: []string{"#F8E9E6", "#D9E8F5", "#E8F0D9", "#F5E6C8", "#2A2A2A"}},
	{ID: "neon-grid", Name: "Neon Grid", Tags: []string{"neon", "retro"}, Colors: []string{"#0B0B12", "#FF2E97", "#2EF2C0", "#F7FF3C", "#6B7CFF"}},
	{ID: "forest-lodge", Name: "Forest Lodge", Tags: []string{"nature", "warm"}, Colors: []string{"#1F2A1F", "#3E5C3A", "#C4A574", "#F1E7D0", "#8B4513"}},
	{ID: "ocean-depth", Name: "Ocean Depth", Tags: []string{"cool", "blue"}, Colors: []string{"#021B2D", "#0A3D62", "#3C91B8", "#A8E6CF", "#F0F7FA"}},
	{ID: "brutalist", Name: "Brutalist", Tags: []string{"brutal", "mono"}, Colors: []string{"#000000", "#FFFFFF", "#FF0000", "#FFFF00", "#0000FF"}},
	{ID: "clay-ui", Name: "Clay UI", Tags: []string{"ui", "soft"}, Colors: []string{"#F4F1EC", "#E7DFD4", "#9BB7C8", "#D9896A", "#3D3A36"}},
	{ID: "sunset-market", Name: "Sunset Market", Tags: []string{"warm", "retail"}, Colors: []string{"#2D1E2F", "#E36414", "#FB8B24", "#FFB703", "#FFF6E8"}},
	{ID: "mint-terminal", Name: "Mint Terminal", Tags: []string{"dev", "mono"}, Colors: []string{"#0D1117", "#161B22", "#3FB950", "#58A6FF", "#C9D1D9"}},
	{ID: "rose-gold", Name: "Rose Gold", Tags: []string{"luxury", "fashion"}, Colors: []string{"#1C1412", "#B76E79", "#E8B4B8", "#F7E7CE", "#5C4033"}},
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
	tag, err := apikit.QueryString(r, "tag", 32)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_tag", err.Error(), nil)
		return
	}

	page, err := apikit.QueryInt(r, "page", 1, 1, 50)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_page", err.Error(), nil)
		return
	}
	perPage, err := apikit.QueryInt(r, "perPage", 12, 1, 48)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_perPage", err.Error(), nil)
		return
	}

	needle := strings.ToLower(q)
	tagNeedle := strings.ToLower(tag)
	filtered := make([]paletteItem, 0, len(catalog))
	for _, p := range catalog {
		if tagNeedle != "" {
			ok := false
			for _, t := range p.Tags {
				if strings.EqualFold(t, tagNeedle) {
					ok = true
					break
				}
			}
			if !ok {
				continue
			}
		}
		if needle != "" {
			hay := strings.ToLower(p.Name + " " + p.ID + " " + strings.Join(p.Tags, " "))
			if !strings.Contains(hay, needle) {
				continue
			}
		}
		filtered = append(filtered, p)
	}

	total := len(filtered)
	start := (page - 1) * perPage
	if start > total {
		start = total
	}
	end := start + perPage
	if end > total {
		end = total
	}

	apikit.WriteJSON(w, http.StatusOK, palettesResponse{
		Palettes: filtered[start:end],
		Source:   "catalog",
		Total:    total,
		Page:     page,
		PerPage:  perPage,
	}, "public, s-maxage=3600, stale-while-revalidate=86400")
}
