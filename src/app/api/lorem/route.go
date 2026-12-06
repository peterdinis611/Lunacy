package route

import (
	"net/http"
	"strings"
	"unicode"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type loremResponse struct {
	Text   string `json:"text"`
	Format string `json:"format"`
	Words  int    `json:"words"`
	Source string `json:"source"`
}

var wordBank = []string{
	"design", "systems", "layout", "typography", "contrast", "spacing", "hierarchy",
	"canvas", "component", "frame", "poster", "brand", "palette", "motion",
	"clarity", "structure", "grid", "signal", "studio", "editorial", "gesture",
	"balance", "rhythm", "surface", "accent", "layer", "prototype", "shape",
	"texture", "focus", "craft", "vector", "pixel", "board", "scene", "tone",
}

func titleCase(s string) string {
	if s == "" {
		return s
	}
	runes := []rune(s)
	runes[0] = unicode.ToUpper(runes[0])
	return string(runes)
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	format, err := apikit.QueryEnum(r, "format", "paragraph", []string{
		"word", "words", "sentence", "paragraph", "title", "headline",
	})
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_format", err.Error(), nil)
		return
	}
	count, err := apikit.QueryInt(r, "count", 24, 1, 120)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_count", err.Error(), nil)
		return
	}
	seed, err := apikit.QueryString(r, "seed", 64)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_seed", err.Error(), nil)
		return
	}

	offset := 0
	for _, c := range seed {
		offset = (offset*31 + int(c)) % len(wordBank)
	}

	pick := func(n int) []string {
		out := make([]string, n)
		for i := 0; i < n; i++ {
			out[i] = wordBank[(offset+i)%len(wordBank)]
		}
		return out
	}

	var text string
	words := count
	switch format {
	case "word":
		words = 1
		text = pick(1)[0]
	case "words":
		text = strings.Join(pick(count), " ")
	case "title", "headline":
		if count > 8 {
			count = 8
		}
		words = count
		parts := pick(count)
		for i := range parts {
			parts[i] = titleCase(parts[i])
		}
		text = strings.Join(parts, " ")
	case "sentence":
		if count < 5 {
			count = 8
		}
		if count > 20 {
			count = 20
		}
		words = count
		parts := pick(count)
		parts[0] = titleCase(parts[0])
		text = strings.Join(parts, " ") + "."
	default: // paragraph
		if count < 20 {
			count = 40
		}
		words = count
		parts := pick(count)
		parts[0] = titleCase(parts[0])
		text = strings.Join(parts, " ") + "."
	}

	apikit.WriteJSON(w, http.StatusOK, loremResponse{
		Text:   text,
		Format: format,
		Words:  words,
		Source: "local",
	}, "public, s-maxage=600")
}
