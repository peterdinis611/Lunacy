package route

import (
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type deviceItem struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Category string  `json:"category"`
	W        int     `json:"w"`
	H        int     `json:"h"`
	Ratio    float64 `json:"ratio"`
	Tags     []string `json:"tags"`
}

type devicesResponse struct {
	Devices []deviceItem `json:"devices"`
	Source  string       `json:"source"`
	Total   int          `json:"total"`
	Page    int          `json:"page"`
	PerPage int          `json:"perPage"`
}

var devices = []deviceItem{
	{ID: "iphone-16", Name: "iPhone 16", Category: "phone", W: 393, H: 852, Tags: []string{"ios", "mobile"}},
	{ID: "iphone-se", Name: "iPhone SE", Category: "phone", W: 375, H: 667, Tags: []string{"ios", "mobile"}},
	{ID: "pixel-8", Name: "Pixel 8", Category: "phone", W: 412, H: 915, Tags: []string{"android", "mobile"}},
	{ID: "galaxy-s24", Name: "Galaxy S24", Category: "phone", W: 360, H: 780, Tags: []string{"android", "mobile"}},
	{ID: "ipad-11", Name: "iPad 11\"", Category: "tablet", W: 820, H: 1180, Tags: []string{"ios", "tablet"}},
	{ID: "ipad-pro-13", Name: "iPad Pro 13\"", Category: "tablet", W: 1024, H: 1366, Tags: []string{"ios", "tablet"}},
	{ID: "surface", Name: "Surface Pro", Category: "tablet", W: 912, H: 1368, Tags: []string{"windows", "tablet"}},
	{ID: "macbook-13", Name: "MacBook 13\"", Category: "laptop", W: 1280, H: 800, Tags: []string{"desktop", "laptop"}},
	{ID: "macbook-16", Name: "MacBook 16\"", Category: "laptop", W: 1728, H: 1117, Tags: []string{"desktop", "laptop"}},
	{ID: "desktop-hd", Name: "Desktop HD", Category: "desktop", W: 1440, H: 900, Tags: []string{"desktop", "web"}},
	{ID: "desktop-fhd", Name: "Desktop FHD", Category: "desktop", W: 1920, H: 1080, Tags: []string{"desktop", "web"}},
	{ID: "desktop-qhd", Name: "Desktop QHD", Category: "desktop", W: 2560, H: 1440, Tags: []string{"desktop", "web"}},
	{ID: "watch-ultra", Name: "Apple Watch Ultra", Category: "watch", W: 205, H: 251, Tags: []string{"wearable", "ios"}},
	{ID: "story-9x16", Name: "Story 9:16", Category: "social", W: 1080, H: 1920, Tags: []string{"instagram", "social"}},
	{ID: "post-1x1", Name: "Post 1:1", Category: "social", W: 1080, H: 1080, Tags: []string{"instagram", "social"}},
	{ID: "cover-16x9", Name: "Cover 16:9", Category: "social", W: 1920, H: 1080, Tags: []string{"youtube", "social"}},
	{ID: "a4", Name: "A4", Category: "print", W: 794, H: 1123, Tags: []string{"print", "paper"}},
	{ID: "letter", Name: "US Letter", Category: "print", W: 816, H: 1056, Tags: []string{"print", "paper"}},
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	category, err := apikit.QueryEnum(r, "category", "", []string{
		"", "phone", "tablet", "laptop", "desktop", "watch", "social", "print",
	})
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_category", err.Error(), nil)
		return
	}
	q, err := apikit.QueryString(r, "q", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}
	page, err := apikit.QueryInt(r, "page", 1, 1, 100)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_page", err.Error(), nil)
		return
	}
	perPage, err := apikit.QueryInt(r, "perPage", 24, 1, 50)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_perPage", err.Error(), nil)
		return
	}

	filtered := make([]deviceItem, 0, len(devices))
	ql := strings.ToLower(q)
	for _, d := range devices {
		item := d
		if item.H > 0 {
			item.Ratio = float64(item.W) / float64(item.H)
			item.Ratio = float64(int(item.Ratio*100+0.5)) / 100
		}
		if category != "" && item.Category != category {
			continue
		}
		if ql != "" {
			hay := strings.ToLower(item.ID + " " + item.Name + " " + item.Category + " " + strings.Join(item.Tags, " "))
			if !strings.Contains(hay, ql) {
				continue
			}
		}
		filtered = append(filtered, item)
	}

	start := (page - 1) * perPage
	if start > len(filtered) {
		start = len(filtered)
	}
	end := start + perPage
	if end > len(filtered) {
		end = len(filtered)
	}

	apikit.WriteJSON(w, http.StatusOK, devicesResponse{
		Devices: filtered[start:end],
		Source:  "local",
		Total:   len(filtered),
		Page:    page,
		PerPage: perPage,
	}, "public, s-maxage=86400")
}
