package route

import (
	"fmt"
	"math"
	"net/http"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type contrastResponse struct {
	Foreground string             `json:"foreground"`
	Background string             `json:"background"`
	Ratio      float64            `json:"ratio"`
	RatioLabel string             `json:"ratioLabel"`
	AA         map[string]bool    `json:"aa"`
	AAA        map[string]bool    `json:"aaa"`
	Suggestion map[string]string  `json:"suggestion,omitempty"`
	Error      string             `json:"error,omitempty"`
}

func relativeLuminance(hex string) float64 {
	h := strings.TrimPrefix(hex, "#")
	var r, g, b int64
	_, _ = fmt.Sscanf(h, "%02x%02x%02x", &r, &g, &b)
	rf := channel(float64(r) / 255)
	gf := channel(float64(g) / 255)
	bf := channel(float64(b) / 255)
	return 0.2126*rf + 0.7152*gf + 0.0722*bf
}

func channel(c float64) float64 {
	if c <= 0.03928 {
		return c / 12.92
	}
	return math.Pow((c+0.055)/1.055, 2.4)
}

func contrastRatio(a, b string) float64 {
	l1 := relativeLuminance(a)
	l2 := relativeLuminance(b)
	lighter := math.Max(l1, l2)
	darker := math.Min(l1, l2)
	return (lighter + 0.05) / (darker + 0.05)
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	fgRaw, err := apikit.QueryString(r, "fg", 16)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_fg", err.Error(), nil)
		return
	}
	bgRaw, err := apikit.QueryString(r, "bg", 16)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_bg", err.Error(), nil)
		return
	}
	if fgRaw == "" {
		fgRaw = r.URL.Query().Get("foreground")
	}
	if bgRaw == "" {
		bgRaw = r.URL.Query().Get("background")
	}

	fg, okFG := apikit.NormalizeHex(fgRaw)
	bg, okBG := apikit.NormalizeHex(bgRaw)
	if !okFG || !okBG {
		details := map[string]string{}
		if !okFG {
			details["fg"] = "expected #RGB or #RRGGBB"
		}
		if !okBG {
			details["bg"] = "expected #RGB or #RRGGBB"
		}
		apikit.WriteError(w, http.StatusBadRequest, "invalid_hex",
			"Both fg and bg must be valid hex colors", details)
		return
	}

	ratio := contrastRatio(fg, bg)
	payload := contrastResponse{
		Foreground: fg,
		Background: bg,
		Ratio:      math.Round(ratio*100) / 100,
		RatioLabel: fmt.Sprintf("%.2f:1", ratio),
		AA: map[string]bool{
			"normal": ratio >= 4.5,
			"large":  ratio >= 3.0,
			"ui":     ratio >= 3.0,
		},
		AAA: map[string]bool{
			"normal": ratio >= 7.0,
			"large":  ratio >= 4.5,
		},
	}
	if ratio < 4.5 {
		payload.Suggestion = map[string]string{
			"tip": "Increase contrast: darken text or lighten the background for AA normal text.",
		}
	}

	apikit.WriteJSON(w, http.StatusOK, payload, "public, s-maxage=86400")
}
