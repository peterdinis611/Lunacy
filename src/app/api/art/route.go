package route

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

type artItem struct {
	ID          string `json:"id"`
	Src         string `json:"src"`
	Thumb       string `json:"thumb"`
	Title       string `json:"title"`
	Artist      string `json:"artist"`
	Date        string `json:"date,omitempty"`
	PageURL     string `json:"pageUrl"`
	Provider    string `json:"provider"`
	License     string `json:"license"`
	Attribution string `json:"attribution"`
	Width       int    `json:"w,omitempty"`
	Height      int    `json:"h,omitempty"`
}

type artResponse struct {
	Items  []artItem `json:"items"`
	Source string    `json:"source"`
	Total  int       `json:"total"`
	Page   int       `json:"page"`
	Error  string    `json:"error,omitempty"`
}

var artHTTP = &http.Client{Timeout: 14 * time.Second}

func writeArtJSON(w http.ResponseWriter, status int, payload artResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func fetchAIC(query string, page, limit int) (artResponse, bool) {
	u := fmt.Sprintf(
		"https://api.artic.edu/api/v1/artworks/search?q=%s&page=%d&limit=%d&fields=id,title,artist_display,date_display,image_id,is_public_domain,thumbnail",
		url.QueryEscape(query), page, limit,
	)
	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return artResponse{}, false
	}
	req.Header.Set("Accept", "application/json")

	res, err := artHTTP.Do(req)
	if err != nil {
		return artResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return artResponse{}, false
	}

	var data struct {
		Pagination struct {
			Total int `json:"total"`
		} `json:"pagination"`
		Data []struct {
			ID             int     `json:"id"`
			Title          string  `json:"title"`
			ArtistDisplay  string  `json:"artist_display"`
			DateDisplay    string  `json:"date_display"`
			ImageID        *string `json:"image_id"`
			IsPublicDomain bool    `json:"is_public_domain"`
			Thumbnail      *struct {
				Width  int `json:"width"`
				Height int `json:"height"`
			} `json:"thumbnail"`
		} `json:"data"`
		Config struct {
			IIIFURL string `json:"iiif_url"`
		} `json:"config"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return artResponse{}, false
	}

	iiif := data.Config.IIIFURL
	if iiif == "" {
		iiif = "https://www.artic.edu/iiif/2"
	}

	items := make([]artItem, 0, len(data.Data))
	for _, row := range data.Data {
		if !row.IsPublicDomain || row.ImageID == nil || *row.ImageID == "" {
			continue
		}
		src := fmt.Sprintf("%s/%s/full/843,/0/default.jpg", iiif, *row.ImageID)
		thumb := fmt.Sprintf("%s/%s/full/400,/0/default.jpg", iiif, *row.ImageID)
		w, h := 843, 0
		if row.Thumbnail != nil {
			w, h = row.Thumbnail.Width, row.Thumbnail.Height
		}
		artist := strings.Split(row.ArtistDisplay, "\n")[0]
		items = append(items, artItem{
			ID:          fmt.Sprintf("aic-%d", row.ID),
			Src:         src,
			Thumb:       thumb,
			Title:       row.Title,
			Artist:      artist,
			Date:        row.DateDisplay,
			PageURL:     fmt.Sprintf("https://www.artic.edu/artworks/%d", row.ID),
			Provider:    "aic",
			License:     "public domain",
			Attribution: fmt.Sprintf("\"%s\" by %s, public domain, via Art Institute of Chicago", row.Title, artist),
			Width:       w,
			Height:      h,
		})
	}

	return artResponse{
		Items:  items,
		Source: "aic",
		Total:  data.Pagination.Total,
		Page:   page,
	}, true
}

func fetchMetObject(id int) (*artItem, bool) {
	u := fmt.Sprintf("https://collectionapi.metmuseum.org/public/collection/v1/objects/%d", id)
	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return nil, false
	}
	res, err := artHTTP.Do(req)
	if err != nil {
		return nil, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, false
	}

	var obj struct {
		ObjectID          int    `json:"objectID"`
		Title             string `json:"title"`
		ArtistDisplayName string `json:"artistDisplayName"`
		ObjectDate        string `json:"objectDate"`
		PrimaryImage      string `json:"primaryImage"`
		PrimaryImageSmall string `json:"primaryImageSmall"`
		IsPublicDomain    bool   `json:"isPublicDomain"`
		ObjectURL         string `json:"objectURL"`
	}
	if err := json.NewDecoder(res.Body).Decode(&obj); err != nil {
		return nil, false
	}
	if !obj.IsPublicDomain || obj.PrimaryImage == "" {
		return nil, false
	}
	artist := obj.ArtistDisplayName
	if artist == "" {
		artist = "Unknown"
	}
	thumb := obj.PrimaryImageSmall
	if thumb == "" {
		thumb = obj.PrimaryImage
	}
	return &artItem{
		ID:          fmt.Sprintf("met-%d", obj.ObjectID),
		Src:         obj.PrimaryImage,
		Thumb:       thumb,
		Title:       obj.Title,
		Artist:      artist,
		Date:        obj.ObjectDate,
		PageURL:     obj.ObjectURL,
		Provider:    "met",
		License:     "public domain (CC0)",
		Attribution: fmt.Sprintf("\"%s\" by %s, public domain, via The Met", obj.Title, artist),
	}, true
}

func fetchMet(query string, page, limit int) (artResponse, bool) {
	u := fmt.Sprintf(
		"https://collectionapi.metmuseum.org/public/collection/v1/search?q=%s&hasImages=true",
		url.QueryEscape(query),
	)
	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return artResponse{}, false
	}
	res, err := artHTTP.Do(req)
	if err != nil {
		return artResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return artResponse{}, false
	}

	var data struct {
		Total     int   `json:"total"`
		ObjectIDs []int `json:"objectIDs"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return artResponse{}, false
	}
	if data.Total == 0 || len(data.ObjectIDs) == 0 {
		return artResponse{Items: []artItem{}, Source: "met", Total: 0, Page: page}, true
	}

	start := (page - 1) * limit
	if start >= len(data.ObjectIDs) {
		return artResponse{Items: []artItem{}, Source: "met", Total: data.Total, Page: page}, true
	}
	end := start + limit
	if end > len(data.ObjectIDs) {
		end = len(data.ObjectIDs)
	}
	// Cap Met detail fetches — each ID is a separate HTTP call.
	ids := data.ObjectIDs[start:end]
	if len(ids) > 12 {
		ids = ids[:12]
	}

	items := make([]artItem, 0, len(ids))
	for _, id := range ids {
		if item, ok := fetchMetObject(id); ok {
			items = append(items, *item)
		}
	}

	return artResponse{
		Items:  items,
		Source: "met",
		Total:  data.Total,
		Page:   page,
	}, true
}

func GET(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if q == "" {
		q = "landscape"
	}
	source := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("source")))
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 24 {
		limit = 18
	}

	switch source {
	case "met":
		if payload, ok := fetchMet(q, page, limit); ok {
			writeArtJSON(w, http.StatusOK, payload, "public, s-maxage=1800, stale-while-revalidate=86400")
			return
		}
	case "aic", "":
		if payload, ok := fetchAIC(q, page, limit); ok {
			writeArtJSON(w, http.StatusOK, payload, "public, s-maxage=1800, stale-while-revalidate=86400")
			return
		}
		if source == "aic" {
			break
		}
		if payload, ok := fetchMet(q, page, limit); ok {
			writeArtJSON(w, http.StatusOK, payload, "public, s-maxage=1800, stale-while-revalidate=86400")
			return
		}
	default:
		if payload, ok := fetchAIC(q, page, limit); ok {
			writeArtJSON(w, http.StatusOK, payload, "public, s-maxage=1800, stale-while-revalidate=86400")
			return
		}
	}

	writeArtJSON(w, http.StatusOK, artResponse{
		Items:  []artItem{},
		Source: "none",
		Total:  0,
		Page:   page,
		Error:  "Art API momentálne neodpovedá",
	}, "no-store")
}
