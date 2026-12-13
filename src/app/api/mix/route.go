package route

import (
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type mixSwatch struct {
	Hex   string  `json:"hex"`
	T     float64 `json:"t"`
	Label string  `json:"label,omitempty"`
}

type mixResponse struct {
	A      string      `json:"a"`
	B      string      `json:"b"`
	Mode   string      `json:"mode"`
	Steps  int         `json:"steps"`
	Result string      `json:"result"`
	Ramp   []mixSwatch `json:"ramp"`
	Source string      `json:"source"`
}

func parseRGB(hex string) (r, g, b float64, ok bool) {
	h := strings.TrimPrefix(strings.ToUpper(hex), "#")
	if len(h) != 6 {
		return 0, 0, 0, false
	}
	var ri, gi, bi int
	if _, err := fmt.Sscanf(h, "%02x%02x%02x", &ri, &gi, &bi); err != nil {
		return 0, 0, 0, false
	}
	return float64(ri), float64(gi), float64(bi), true
}

func toHex(r, g, b float64) string {
	clamp := func(v float64) int {
		n := int(math.Round(v))
		if n < 0 {
			return 0
		}
		if n > 255 {
			return 255
		}
		return n
	}
	return fmt.Sprintf("#%02X%02X%02X", clamp(r), clamp(g), clamp(b))
}

func srgbToLinear(c float64) float64 {
	c = c / 255
	if c <= 0.04045 {
		return c / 12.92
	}
	return math.Pow((c+0.055)/1.055, 2.4)
}

func linearToSrgb(c float64) float64 {
	if c <= 0.0031308 {
		return 12.92 * c * 255
	}
	return (1.055*math.Pow(c, 1/2.4) - 0.055) * 255
}

func mixRGB(a, b string, t float64) string {
	ar, ag, ab, _ := parseRGB(a)
	br, bg, bb, _ := parseRGB(b)
	return toHex(
		ar+(br-ar)*t,
		ag+(bg-ag)*t,
		ab+(bb-ab)*t,
	)
}

func mixLinear(a, b string, t float64) string {
	ar, ag, ab, _ := parseRGB(a)
	br, bg, bb, _ := parseRGB(b)
	lr := srgbToLinear(ar)*(1-t) + srgbToLinear(br)*t
	lg := srgbToLinear(ag)*(1-t) + srgbToLinear(bg)*t
	lb := srgbToLinear(ab)*(1-t) + srgbToLinear(bb)*t
	return toHex(linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb))
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	aRaw, err := apikit.QueryString(r, "a", 16)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_a", err.Error(), nil)
		return
	}
	bRaw, err := apikit.QueryString(r, "b", 16)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_b", err.Error(), nil)
		return
	}
	a, okA := apikit.NormalizeHex(aRaw)
	b, okB := apikit.NormalizeHex(bRaw)
	if !okA || !okB {
		details := map[string]string{}
		if !okA {
			details["a"] = "expected #RGB or #RRGGBB"
		}
		if !okB {
			details["b"] = "expected #RGB or #RRGGBB"
		}
		apikit.WriteError(w, http.StatusBadRequest, "invalid_hex",
			"Both a and b must be valid hex colors", details)
		return
	}

	mode, err := apikit.QueryEnum(r, "mode", "rgb", []string{"rgb", "linear"})
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_mode", err.Error(), nil)
		return
	}
	steps, err := apikit.QueryInt(r, "steps", 5, 2, 24)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_steps", err.Error(), nil)
		return
	}

	tRaw := strings.TrimSpace(r.URL.Query().Get("t"))
	t := 0.5
	if tRaw != "" {
		parsed, convErr := strconv.ParseFloat(tRaw, 64)
		if convErr != nil || parsed < 0 || parsed > 1 {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_t",
				"t must be a number between 0 and 1", nil)
			return
		}
		t = parsed
	}

	mixFn := mixRGB
	if mode == "linear" {
		mixFn = mixLinear
	}

	ramp := make([]mixSwatch, 0, steps)
	for i := 0; i < steps; i++ {
		stepT := float64(i) / float64(steps-1)
		ramp = append(ramp, mixSwatch{
			Hex: mixFn(a, b, stepT),
			T:   math.Round(stepT*1000) / 1000,
		})
	}
	result := mixFn(a, b, t)
	for i := range ramp {
		if math.Abs(ramp[i].T-t) < 0.001 {
			ramp[i].Label = "result"
		}
	}

	apikit.WriteJSON(w, http.StatusOK, mixResponse{
		A:      a,
		B:      b,
		Mode:   mode,
		Steps:  steps,
		Result: result,
		Ramp:   ramp,
		Source: "local",
	}, "public, s-maxage=86400")
}
