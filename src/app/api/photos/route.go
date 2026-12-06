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

type photoItem struct {
	ID              string `json:"id"`
	Src             string `json:"src"`
	Thumb           string `json:"thumb"`
	Width           int    `json:"w"`
	Height          int    `json:"h"`
	Alt             string `json:"alt"`
	Photographer    string `json:"photographer"`
	PhotographerURL string `json:"photographerUrl,omitempty"`
	PageURL         string `json:"pageUrl"`
	Provider        string `json:"provider"`
	Attribution     string `json:"attribution"`
}

type photosResponse struct {
	Photos  []photoItem `json:"photos"`
	Source  string      `json:"source"`
	Total   int         `json:"total"`
	Page    int         `json:"page"`
	PerPage int         `json:"perPage"`
	Error   string      `json:"error,omitempty"`
}

var photoHTTP = &http.Client{Timeout: 12 * time.Second}

func writePhotosJSON(w http.ResponseWriter, status int, payload photosResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func fetchPicsum(query string, page, perPage int) (photosResponse, bool) {
	// Free placeholder photos, no API key.
	u := fmt.Sprintf(
		"https://picsum.photos/v2/list?page=%d&limit=%d",
		page, perPage,
	)
	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return photosResponse{}, false
	}
	req.Header.Set("Accept", "application/json")

	res, err := photoHTTP.Do(req)
	if err != nil {
		return photosResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return photosResponse{}, false
	}

	var rows []struct {
		ID          string `json:"id"`
		Author      string `json:"author"`
		Width       int    `json:"width"`
		Height      int    `json:"height"`
		URL         string `json:"url"`
		DownloadURL string `json:"download_url"`
	}
	if err := json.NewDecoder(res.Body).Decode(&rows); err != nil {
		return photosResponse{}, false
	}
	if len(rows) == 0 {
		return photosResponse{}, false
	}

	seed := strings.ToLower(strings.TrimSpace(query))
	photos := make([]photoItem, 0, len(rows))
	for i, p := range rows {
		idNum := p.ID
		w, h := 1200, 800
		if p.Width > 0 && p.Height > 0 {
			w, h = p.Width, p.Height
			if w > 1600 {
				h = h * 1600 / w
				w = 1600
			}
		}
		src := fmt.Sprintf("https://picsum.photos/id/%s/%d/%d", idNum, w, h)
		thumb := fmt.Sprintf("https://picsum.photos/id/%s/320/220", idNum)
		if seed != "" {
			src = fmt.Sprintf(
				"https://picsum.photos/seed/%s-%d/%d/%d",
				url.PathEscape(seed), i+page*perPage, w, h,
			)
			thumb = fmt.Sprintf(
				"https://picsum.photos/seed/%s-%d/320/220",
				url.PathEscape(seed), i+page*perPage,
			)
		}
		photos = append(photos, photoItem{
			ID:           fmt.Sprintf("picsum-%s-%d", idNum, i),
			Src:          src,
			Thumb:        thumb,
			Width:        w,
			Height:       h,
			Alt:          fmt.Sprintf("Photo by %s", p.Author),
			Photographer: p.Author,
			PageURL:      p.URL,
			Provider:     "picsum",
			Attribution:  fmt.Sprintf("Photo by %s via Lorem Picsum", p.Author),
		})
	}

	return photosResponse{
		Photos:  photos,
		Source:  "picsum",
		Total:   len(photos),
		Page:    page,
		PerPage: perPage,
	}, true
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	q, err := apikit.QueryString(r, "q", 80)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}
	if q == "" {
		q = "design"
	}
	page, err := apikit.QueryInt(r, "page", 1, 1, 100)
	if err != nil {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_page", err.Error(), nil)
			return
		}
		page = apikit.QueryIntClamp(r, "page", 1, 1, 100)
	}
	perPage, err := apikit.QueryInt(r, "perPage", 24, 1, 40)
	if err != nil {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_perPage", err.Error(), nil)
			return
		}
		perPage = apikit.QueryIntClamp(r, "perPage", 24, 1, 40)
	}

	if payload, ok := fetchPicsum(q, page, perPage); ok {
		writePhotosJSON(w, http.StatusOK, payload, "public, s-maxage=600, stale-while-revalidate=3600")
		return
	}

	writePhotosJSON(w, http.StatusOK, photosResponse{
		Photos:  []photoItem{},
		Source:  "picsum",
		Total:   0,
		Page:    page,
		PerPage: perPage,
		Error:   "Picsum momentálne neodpovedá. Skús znova o chvíľu.",
	}, "no-store")
}
