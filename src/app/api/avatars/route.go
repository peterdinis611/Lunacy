package route

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type avatarStyle struct {
	ID    string `json:"id"`
	Label string `json:"label"`
}

type avatarItem struct {
	ID    string `json:"id"`
	Style string `json:"style"`
	Seed  string `json:"seed"`
	Src   string `json:"src"`
	Label string `json:"label"`
}

type avatarsResponse struct {
	Styles  []avatarStyle `json:"styles"`
	Avatars []avatarItem  `json:"avatars"`
	Source  string        `json:"source"`
	Error   string        `json:"error,omitempty"`
}

var dicebearStyles = []avatarStyle{
	{ID: "avataaars", Label: "Avataaars"},
	{ID: "lorelei", Label: "Lorelei"},
	{ID: "notionists", Label: "Notionists"},
	{ID: "bottts", Label: "Bottts"},
	{ID: "shapes", Label: "Shapes"},
	{ID: "identicon", Label: "Identicon"},
	{ID: "thumbs", Label: "Thumbs"},
	{ID: "fun-emoji", Label: "Fun emoji"},
	{ID: "adventurer", Label: "Adventurer"},
	{ID: "icons", Label: "Icons"},
}

func writeAvatarsJSON(w http.ResponseWriter, status int, payload avatarsResponse) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func randomSeed() string {
	buf := make([]byte, 4)
	if _, err := rand.Read(buf); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(buf)
}

func dicebearURL(style, seed string) string {
	return fmt.Sprintf(
		"https://api.dicebear.com/9.x/%s/svg?seed=%s&backgroundType=solid&backgroundColor=0e0e13",
		url.PathEscape(style),
		url.QueryEscape(seed),
	)
}

func validStyle(id string) bool {
	for _, s := range dicebearStyles {
		if s.ID == id {
			return true
		}
	}
	return false
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	style := strings.TrimSpace(r.URL.Query().Get("style"))
	if style != "" && !validStyle(style) {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_style",
				"Unknown avatar style", map[string]string{"style": style})
			return
		}
		style = "avataaars"
	}
	if style == "" {
		style = "avataaars"
	}

	count, err := apikit.QueryInt(r, "count", 12, 1, 24)
	if err != nil {
		if apikit.Strict(r) {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_count", err.Error(), nil)
			return
		}
		count = apikit.QueryIntClamp(r, "count", 12, 1, 24)
	}

	seedParam, err := apikit.QueryString(r, "seed", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_seed", err.Error(), nil)
		return
	}
	avatars := make([]avatarItem, 0, count)
	for i := 0; i < count; i++ {
		seed := seedParam
		if seed == "" {
			seed = randomSeed()
		} else if i > 0 {
			seed = fmt.Sprintf("%s-%d", seedParam, i)
		}
		avatars = append(avatars, avatarItem{
			ID:    fmt.Sprintf("%s-%s", style, seed),
			Style: style,
			Seed:  seed,
			Src:   dicebearURL(style, seed),
			Label: fmt.Sprintf("%s · %s", style, seed),
		})
	}

	writeAvatarsJSON(w, http.StatusOK, avatarsResponse{
		Styles:  dicebearStyles,
		Avatars: avatars,
		Source:  "dicebear",
	})
}
