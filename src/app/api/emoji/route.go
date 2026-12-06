package route

import (
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type emojiItem struct {
	Emoji string   `json:"emoji"`
	Name  string   `json:"name"`
	Tags  []string `json:"tags"`
}

type emojiResponse struct {
	Items  []emojiItem `json:"items"`
	Source string      `json:"source"`
	Total  int         `json:"total"`
}

var emojiCatalog = []emojiItem{
	{Emoji: "✨", Name: "sparkles", Tags: []string{"magic", "design"}},
	{Emoji: "🎨", Name: "art", Tags: []string{"design", "palette"}},
	{Emoji: "🚀", Name: "rocket", Tags: []string{"launch", "speed"}},
	{Emoji: "💡", Name: "idea", Tags: []string{"light", "creative"}},
	{Emoji: "🔥", Name: "fire", Tags: []string{"hot", "trend"}},
	{Emoji: "⭐", Name: "star", Tags: []string{"favorite", "rating"}},
	{Emoji: "❤️", Name: "heart", Tags: []string{"love", "like"}},
	{Emoji: "🎯", Name: "target", Tags: []string{"goal", "focus"}},
	{Emoji: "🧩", Name: "puzzle", Tags: []string{"component", "system"}},
	{Emoji: "📐", Name: "triangle-ruler", Tags: []string{"geometry", "layout"}},
	{Emoji: "🖼️", Name: "framed-picture", Tags: []string{"image", "media"}},
	{Emoji: "📝", Name: "memo", Tags: []string{"text", "notes"}},
	{Emoji: "🌙", Name: "moon", Tags: []string{"dark", "night"}},
	{Emoji: "☀️", Name: "sun", Tags: []string{"light", "day"}},
	{Emoji: "✅", Name: "check", Tags: []string{"done", "success"}},
	{Emoji: "⚠️", Name: "warning", Tags: []string{"alert", "caution"}},
	{Emoji: "🎧", Name: "headphones", Tags: []string{"audio", "music"}},
	{Emoji: "📱", Name: "phone", Tags: []string{"mobile", "device"}},
	{Emoji: "💻", Name: "laptop", Tags: []string{"work", "dev"}},
	{Emoji: "🌍", Name: "globe", Tags: []string{"world", "web"}},
	{Emoji: "🎁", Name: "gift", Tags: []string{"promo", "reward"}},
	{Emoji: "⚡", Name: "zap", Tags: []string{"energy", "fast"}},
	{Emoji: "🧠", Name: "brain", Tags: []string{"ai", "think"}},
	{Emoji: "🛠️", Name: "tools", Tags: []string{"build", "craft"}},
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	q, err := apikit.QueryString(r, "q", 48)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_q", err.Error(), nil)
		return
	}
	limit, err := apikit.QueryInt(r, "limit", 24, 1, 48)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_limit", err.Error(), nil)
		return
	}

	needle := strings.ToLower(q)
	out := make([]emojiItem, 0, len(emojiCatalog))
	for _, item := range emojiCatalog {
		if needle == "" {
			out = append(out, item)
			continue
		}
		hay := strings.ToLower(item.Name + " " + strings.Join(item.Tags, " "))
		if strings.Contains(hay, needle) || strings.Contains(item.Emoji, q) {
			out = append(out, item)
		}
	}
	if len(out) > limit {
		out = out[:limit]
	}

	apikit.WriteJSON(w, http.StatusOK, emojiResponse{
		Items:  out,
		Source: "catalog",
		Total:  len(out),
	}, "public, s-maxage=86400")
}
