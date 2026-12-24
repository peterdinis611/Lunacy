package route

import (
	"encoding/json"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type fontItem struct {
	Family     string   `json:"family"`
	Category   string   `json:"category"`
	Variants   []string `json:"variants"`
	Popularity int      `json:"popularity"`
}

type fontsResponse struct {
	Fonts  []fontItem `json:"fonts"`
	Source string     `json:"source"`
	Total  int        `json:"total"`
}

var fallbackFonts = []fontItem{
	{Family: "Inter", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 1},
	{Family: "Roboto", Category: "sans-serif", Variants: []string{"400", "500", "700"}, Popularity: 2},
	{Family: "Open Sans", Category: "sans-serif", Variants: []string{"400", "600", "700"}, Popularity: 3},
	{Family: "Montserrat", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 4},
	{Family: "Poppins", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 5},
	{Family: "Lato", Category: "sans-serif", Variants: []string{"400", "700"}, Popularity: 6},
	{Family: "Nunito", Category: "sans-serif", Variants: []string{"400", "600", "700"}, Popularity: 7},
	{Family: "Raleway", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 8},
	{Family: "Work Sans", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 9},
	{Family: "DM Sans", Category: "sans-serif", Variants: []string{"400", "500", "700"}, Popularity: 10},
	{Family: "Space Grotesk", Category: "sans-serif", Variants: []string{"400", "500", "700"}, Popularity: 11},
	{Family: "Manrope", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 12},
	{Family: "Playfair Display", Category: "serif", Variants: []string{"400", "500", "700"}, Popularity: 13},
	{Family: "Merriweather", Category: "serif", Variants: []string{"400", "700"}, Popularity: 14},
	{Family: "Lora", Category: "serif", Variants: []string{"400", "500", "700"}, Popularity: 15},
	{Family: "Source Serif 4", Category: "serif", Variants: []string{"400", "600", "700"}, Popularity: 16},
	{Family: "EB Garamond", Category: "serif", Variants: []string{"400", "500", "700"}, Popularity: 17},
	{Family: "Libre Baskerville", Category: "serif", Variants: []string{"400", "700"}, Popularity: 18},
	{Family: "JetBrains Mono", Category: "monospace", Variants: []string{"400", "500", "700"}, Popularity: 19},
	{Family: "Fira Code", Category: "monospace", Variants: []string{"400", "500", "700"}, Popularity: 20},
	{Family: "Source Code Pro", Category: "monospace", Variants: []string{"400", "600", "700"}, Popularity: 21},
	{Family: "IBM Plex Mono", Category: "monospace", Variants: []string{"400", "500", "600"}, Popularity: 22},
	{Family: "Oswald", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 23},
	{Family: "Bebas Neue", Category: "display", Variants: []string{"400"}, Popularity: 24},
	{Family: "Pacifico", Category: "handwriting", Variants: []string{"400"}, Popularity: 25},
	{Family: "Caveat", Category: "handwriting", Variants: []string{"400", "600", "700"}, Popularity: 26},
	{Family: "Dancing Script", Category: "handwriting", Variants: []string{"400", "600", "700"}, Popularity: 27},
	{Family: "Archivo Black", Category: "display", Variants: []string{"400"}, Popularity: 28},
	{Family: "Anton", Category: "display", Variants: []string{"400"}, Popularity: 29},
	{Family: "Outfit", Category: "sans-serif", Variants: []string{"400", "500", "600", "700"}, Popularity: 30},
}

var httpClient = &http.Client{Timeout: 12 * time.Second}

func filterFonts(fonts []fontItem, query string) []fontItem {
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		return fonts
	}
	out := make([]fontItem, 0, len(fonts))
	for _, font := range fonts {
		if strings.Contains(strings.ToLower(font.Family), q) ||
			strings.Contains(strings.ToLower(font.Category), q) {
			out = append(out, font)
		}
	}
	return out
}

func limitFonts(fonts []fontItem, max int) []fontItem {
	if len(fonts) <= max {
		return fonts
	}
	return fonts[:max]
}

func writeJSON(w http.ResponseWriter, status int, payload fontsResponse, cacheControl string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cacheControl)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func fetchOfficialAPI(query string) (fontsResponse, bool) {
	key := strings.TrimSpace(os.Getenv("GOOGLE_FONTS_API_KEY"))
	if key == "" {
		return fontsResponse{}, false
	}

	req, err := http.NewRequest(http.MethodGet, "https://www.googleapis.com/webfonts/v1/webfonts?sort=popularity&key="+key, nil)
	if err != nil {
		return fontsResponse{}, false
	}

	res, err := httpClient.Do(req)
	if err != nil {
		return fontsResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return fontsResponse{}, false
	}

	var data struct {
		Items []struct {
			Family   string   `json:"family"`
			Category string   `json:"category"`
			Variants []string `json:"variants"`
		} `json:"items"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return fontsResponse{}, false
	}

	fonts := make([]fontItem, 0, len(data.Items))
	for i, item := range data.Items {
		if item.Family == "" {
			continue
		}
		variants := item.Variants
		if len(variants) == 0 {
			variants = []string{"400", "700"}
		}
		category := item.Category
		if category == "" {
			category = "sans-serif"
		}
		fonts = append(fonts, fontItem{
			Family:     item.Family,
			Category:   category,
			Variants:   variants,
			Popularity: i + 1,
		})
	}

	filtered := filterFonts(fonts, query)
	return fontsResponse{
		Fonts:  limitFonts(filtered, 80),
		Source: "google-api",
		Total:  len(filtered),
	}, true
}

func fetchMetadata(query string) (fontsResponse, bool) {
	req, err := http.NewRequest(http.MethodGet, "https://fonts.google.com/metadata/fonts", nil)
	if err != nil {
		return fontsResponse{}, false
	}
	req.Header.Set("Accept", "application/json")

	res, err := httpClient.Do(req)
	if err != nil {
		return fontsResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return fontsResponse{}, false
	}

	raw, err := io.ReadAll(res.Body)
	if err != nil {
		return fontsResponse{}, false
	}
	text := strings.TrimPrefix(string(raw), ")]}'\n")
	text = strings.TrimPrefix(text, ")]}'")

	var data struct {
		FamilyMetadataList []struct {
			Family   string   `json:"family"`
			Category string   `json:"category"`
			Variants []string `json:"variants"`
		} `json:"familyMetadataList"`
	}
	if err := json.Unmarshal([]byte(text), &data); err != nil {
		return fontsResponse{}, false
	}

	fonts := make([]fontItem, 0, len(data.FamilyMetadataList))
	for i, item := range data.FamilyMetadataList {
		if item.Family == "" {
			continue
		}
		variants := item.Variants
		if len(variants) == 0 {
			variants = []string{"400", "700"}
		}
		category := item.Category
		if category == "" {
			category = "sans-serif"
		}
		fonts = append(fonts, fontItem{
			Family:     item.Family,
			Category:   category,
			Variants:   variants,
			Popularity: i + 1,
		})
	}

	filtered := filterFonts(fonts, query)
	return fontsResponse{
		Fonts:  limitFonts(filtered, 80),
		Source: "metadata",
		Total:  len(filtered),
	}, true
}

func fallback(query string) fontsResponse {
	filtered := filterFonts(fallbackFonts, query)
	return fontsResponse{
		Fonts:  filtered,
		Source: "fallback",
		Total:  len(filtered),
	}
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.GuardGET(w, r) {
		return
	}
	query := strings.TrimSpace(r.URL.Query().Get("q"))

	if payload, ok := fetchOfficialAPI(query); ok {
		writeJSON(w, http.StatusOK, payload, "public, s-maxage=3600, stale-while-revalidate=86400")
		return
	}

	if payload, ok := fetchMetadata(query); ok {
		writeJSON(w, http.StatusOK, payload, "public, s-maxage=3600, stale-while-revalidate=86400")
		return
	}

	writeJSON(w, http.StatusOK, fallback(query), "public, s-maxage=600")
}
