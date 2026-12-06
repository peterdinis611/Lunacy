package route

import (
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

type colorSwatch struct {
	Hex  string `json:"hex"`
	Name string `json:"name,omitempty"`
}

type colorHarmony struct {
	Mode   string        `json:"mode"`
	Label  string        `json:"label"`
	Colors []colorSwatch `json:"colors"`
}

type colorsResponse struct {
	Seed      string            `json:"seed"`
	Harmonies []colorHarmony    `json:"harmonies"`
	Contrast  map[string]string `json:"contrast"`
	Source    string            `json:"source"`
	Error     string            `json:"error,omitempty"`
}

var colorHTTP = &http.Client{Timeout: 10 * time.Second}

func writeColorsJSON(w http.ResponseWriter, status int, payload colorsResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func normalizeHex(raw string) (string, bool) {
	h := strings.TrimSpace(raw)
	h = strings.TrimPrefix(h, "#")
	if len(h) == 3 {
		h = string([]byte{h[0], h[0], h[1], h[1], h[2], h[2]})
	}
	if len(h) != 6 {
		return "", false
	}
	for _, c := range h {
		ok := (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')
		if !ok {
			return "", false
		}
	}
	return strings.ToUpper(h), true
}

func hexToRGB(hex string) (float64, float64, float64) {
	var r, g, b int64
	_, _ = fmt.Sscanf(hex, "%02x%02x%02x", &r, &g, &b)
	return float64(r), float64(g), float64(b)
}

func rgbToHex(r, g, b float64) string {
	ri := int(math.Round(math.Min(255, math.Max(0, r))))
	gi := int(math.Round(math.Min(255, math.Max(0, g))))
	bi := int(math.Round(math.Min(255, math.Max(0, b))))
	return fmt.Sprintf("#%02X%02X%02X", ri, gi, bi)
}

func rgbToHSL(r, g, b float64) (h, s, l float64) {
	r /= 255
	g /= 255
	b /= 255
	max := math.Max(r, math.Max(g, b))
	min := math.Min(r, math.Min(g, b))
	l = (max + min) / 2
	if max == min {
		return 0, 0, l
	}
	d := max - min
	if l > 0.5 {
		s = d / (2 - max - min)
	} else {
		s = d / (max + min)
	}
	switch max {
	case r:
		h = (g - b) / d
		if g < b {
			h += 6
		}
	case g:
		h = (b-r)/d + 2
	default:
		h = (r-g)/d + 4
	}
	h *= 60
	return h, s, l
}

func hue2rgb(p, q, t float64) float64 {
	if t < 0 {
		t += 1
	}
	if t > 1 {
		t -= 1
	}
	if t < 1.0/6 {
		return p + (q-p)*6*t
	}
	if t < 0.5 {
		return q
	}
	if t < 2.0/3 {
		return p + (q-p)*(2.0/3-t)*6
	}
	return p
}

func hslToRGB(h, s, l float64) (r, g, b float64) {
	if s == 0 {
		v := l * 255
		return v, v, v
	}
	var q float64
	if l < 0.5 {
		q = l * (1 + s)
	} else {
		q = l + s - l*s
	}
	p := 2*l - q
	hk := h / 360
	r = hue2rgb(p, q, hk+1.0/3) * 255
	g = hue2rgb(p, q, hk) * 255
	b = hue2rgb(p, q, hk-1.0/3) * 255
	return
}

func rotateHue(hex string, deg float64) string {
	r, g, b := hexToRGB(hex)
	h, s, l := rgbToHSL(r, g, b)
	h = math.Mod(h+deg, 360)
	if h < 0 {
		h += 360
	}
	rr, gg, bb := hslToRGB(h, s, l)
	return rgbToHex(rr, gg, bb)
}

func shiftLightness(hex string, delta float64) string {
	r, g, b := hexToRGB(hex)
	h, s, l := rgbToHSL(r, g, b)
	l = math.Min(1, math.Max(0, l+delta))
	rr, gg, bb := hslToRGB(h, s, l)
	return rgbToHex(rr, gg, bb)
}

func relativeLuminance(hex string) float64 {
	r, g, b := hexToRGB(hex)
	toLin := func(c float64) float64 {
		c /= 255
		if c <= 0.03928 {
			return c / 12.92
		}
		return math.Pow((c+0.055)/1.055, 2.4)
	}
	return 0.2126*toLin(r) + 0.7152*toLin(g) + 0.0722*toLin(b)
}

func contrastRatio(a, b string) float64 {
	l1 := relativeLuminance(a)
	l2 := relativeLuminance(b)
	if l1 < l2 {
		l1, l2 = l2, l1
	}
	return (l1 + 0.05) / (l2 + 0.05)
}

func localHarmonies(seed string) colorsResponse {
	seedHex := "#" + seed
	harmonies := []colorHarmony{
		{
			Mode:  "complement",
			Label: "Komplement",
			Colors: []colorSwatch{
				{Hex: seedHex},
				{Hex: rotateHue(seed, 180)},
			},
		},
		{
			Mode:  "analogous",
			Label: "Analógové",
			Colors: []colorSwatch{
				{Hex: rotateHue(seed, -30)},
				{Hex: seedHex},
				{Hex: rotateHue(seed, 30)},
				{Hex: rotateHue(seed, 60)},
				{Hex: rotateHue(seed, -60)},
			},
		},
		{
			Mode:  "triad",
			Label: "Triáda",
			Colors: []colorSwatch{
				{Hex: seedHex},
				{Hex: rotateHue(seed, 120)},
				{Hex: rotateHue(seed, 240)},
			},
		},
		{
			Mode:  "split",
			Label: "Split komplement",
			Colors: []colorSwatch{
				{Hex: seedHex},
				{Hex: rotateHue(seed, 150)},
				{Hex: rotateHue(seed, 210)},
			},
		},
		{
			Mode:  "monochrome",
			Label: "Monochróm",
			Colors: []colorSwatch{
				{Hex: shiftLightness(seedHex, -0.28)},
				{Hex: shiftLightness(seedHex, -0.12)},
				{Hex: seedHex},
				{Hex: shiftLightness(seedHex, 0.14)},
				{Hex: shiftLightness(seedHex, 0.28)},
			},
		},
	}

	onWhite := "#111111"
	onBlack := "#F5F5F5"
	if contrastRatio(seedHex, "#FFFFFF") >= 4.5 {
		onWhite = seedHex
	}
	if contrastRatio(seedHex, "#000000") >= 4.5 {
		onBlack = seedHex
	}

	return colorsResponse{
		Seed:      seedHex,
		Harmonies: harmonies,
		Contrast: map[string]string{
			"onWhite":      onWhite,
			"onBlack":      onBlack,
			"ratioOnWhite": fmt.Sprintf("%.2f", contrastRatio(seedHex, "#FFFFFF")),
			"ratioOnBlack": fmt.Sprintf("%.2f", contrastRatio(seedHex, "#000000")),
		},
		Source: "local",
	}
}

func fetchColorAPI(seed, mode string, count int) (colorsResponse, bool) {
	u := fmt.Sprintf(
		"https://www.thecolorapi.com/scheme?hex=%s&mode=%s&count=%d",
		url.QueryEscape(seed), url.QueryEscape(mode), count,
	)
	req, err := http.NewRequest(http.MethodGet, u, nil)
	if err != nil {
		return colorsResponse{}, false
	}
	req.Header.Set("Accept", "application/json")

	res, err := colorHTTP.Do(req)
	if err != nil {
		return colorsResponse{}, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return colorsResponse{}, false
	}

	var data struct {
		Colors []struct {
			Hex struct {
				Value string `json:"value"`
			} `json:"hex"`
			Name struct {
				Value string `json:"value"`
			} `json:"name"`
		} `json:"colors"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return colorsResponse{}, false
	}
	if len(data.Colors) == 0 {
		return colorsResponse{}, false
	}

	swatches := make([]colorSwatch, 0, len(data.Colors))
	for _, c := range data.Colors {
		swatches = append(swatches, colorSwatch{Hex: strings.ToUpper(c.Hex.Value), Name: c.Name.Value})
	}

	base := localHarmonies(seed)
	// Replace matching mode with Color API result when present.
	for i := range base.Harmonies {
		if base.Harmonies[i].Mode == mode {
			base.Harmonies[i].Colors = swatches
		}
	}
	base.Source = "thecolorapi"
	return base, true
}

func GET(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", http.MethodGet)
		writeColorsJSON(w, http.StatusMethodNotAllowed, colorsResponse{
			Error: "Method not allowed",
		}, "no-store")
		return
	}

	raw := r.URL.Query().Get("hex")
	if raw == "" {
		raw = r.URL.Query().Get("seed")
	}
	seed, ok := normalizeHex(raw)
	if !ok {
		if strings.TrimSpace(raw) != "" && (r.URL.Query().Get("strict") == "1") {
			writeColorsJSON(w, http.StatusBadRequest, colorsResponse{
				Error: "Invalid hex color. Use #RGB or #RRGGBB.",
			}, "no-store")
			return
		}
		seed = "E85D04"
	}
	allowedModes := map[string]bool{
		"analogic": true, "complement": true, "triad": true,
		"quad": true, "monochrome": true,
	}
	mode := strings.TrimSpace(r.URL.Query().Get("mode"))
	if mode == "" {
		mode = "analogic"
	} else if !allowedModes[mode] {
		if r.URL.Query().Get("strict") == "1" {
			writeColorsJSON(w, http.StatusBadRequest, colorsResponse{
				Error: "Invalid mode. Use analogic, complement, triad, quad, or monochrome.",
			}, "no-store")
			return
		}
		mode = "analogic"
	}
	count, _ := strconv.Atoi(r.URL.Query().Get("count"))
	if count < 3 || count > 8 {
		if r.URL.Query().Get("count") != "" && r.URL.Query().Get("strict") == "1" {
			writeColorsJSON(w, http.StatusBadRequest, colorsResponse{
				Error: "count must be between 3 and 8",
			}, "no-store")
			return
		}
		count = 5
	}
	preferAPI := r.URL.Query().Get("remote") == "1"

	if preferAPI {
		if payload, ok := fetchColorAPI(seed, mode, count); ok {
			writeColorsJSON(w, http.StatusOK, payload, "public, s-maxage=86400")
			return
		}
	}

	writeColorsJSON(w, http.StatusOK, localHarmonies(seed), "public, s-maxage=86400")
}
