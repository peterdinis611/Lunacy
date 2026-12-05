package route

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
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
	style := strings.TrimSpace(r.URL.Query().Get("style"))
	if style == "" || !validStyle(style) {
		style = "avataaars"
	}
	count, _ := strconv.Atoi(r.URL.Query().Get("count"))
	if count < 1 {
		count = 12
	}
	if count > 24 {
		count = 24
	}

	seedParam := strings.TrimSpace(r.URL.Query().Get("seed"))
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
