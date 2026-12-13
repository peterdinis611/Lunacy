package route

import (
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

type typeStep struct {
	Name     string  `json:"name"`
	Index    int     `json:"index"`
	SizePx   float64 `json:"sizePx"`
	SizeRem  float64 `json:"sizeRem"`
	LineHeight float64 `json:"lineHeight"`
	CSS      string  `json:"css"`
}

type typeScaleResponse struct {
	Base     float64    `json:"base"`
	Ratio    float64    `json:"ratio"`
	RatioName string    `json:"ratioName"`
	Steps    []typeStep `json:"steps"`
	Source   string     `json:"source"`
	Total    int        `json:"total"`
}

var ratioPresets = map[string]float64{
	"minor-second":   1.067,
	"major-second":   1.125,
	"minor-third":    1.2,
	"major-third":    1.25,
	"perfect-fourth": 1.333,
	"augmented-fourth": 1.414,
	"perfect-fifth":  1.5,
	"golden":         1.618,
}

var stepNames = []string{
	"xs", "sm", "base", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl",
}

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet) {
		return
	}

	base, err := apikit.QueryInt(r, "base", 16, 10, 32)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_base", err.Error(), nil)
		return
	}
	count, err := apikit.QueryInt(r, "steps", 8, 3, 12)
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_steps", err.Error(), nil)
		return
	}

	ratioName, err := apikit.QueryEnum(r, "ratio", "major-third", []string{
		"minor-second", "major-second", "minor-third", "major-third",
		"perfect-fourth", "augmented-fourth", "perfect-fifth", "golden", "custom",
	})
	if err != nil {
		apikit.WriteError(w, http.StatusBadRequest, "invalid_ratio", err.Error(), nil)
		return
	}

	ratio := ratioPresets["major-third"]
	if ratioName == "custom" {
		raw := strings.TrimSpace(r.URL.Query().Get("value"))
		if raw == "" {
			apikit.WriteError(w, http.StatusBadRequest, "missing_value",
				"custom ratio requires value= (e.g. 1.2)", nil)
			return
		}
		parsed, convErr := strconv.ParseFloat(raw, 64)
		if convErr != nil || parsed < 1.01 || parsed > 2.5 {
			apikit.WriteError(w, http.StatusBadRequest, "invalid_value",
				"value must be a number between 1.01 and 2.5", nil)
			return
		}
		ratio = parsed
	} else {
		ratio = ratioPresets[ratioName]
	}

	// base sits at index 2 when possible so smaller steps exist below
	baseIndex := 2
	if count <= 4 {
		baseIndex = 1
	}

	out := make([]typeStep, 0, count)
	for i := 0; i < count; i++ {
		power := float64(i - baseIndex)
		size := float64(base) * math.Pow(ratio, power)
		size = math.Round(size*100) / 100
		rem := math.Round((size/16)*1000) / 1000
		lh := 1.2
		if size >= 32 {
			lh = 1.1
		} else if size <= 14 {
			lh = 1.4
		}
		name := stepNames[i]
		if i >= len(stepNames) {
			name = fmt.Sprintf("step-%d", i)
		}
		out = append(out, typeStep{
			Name:       name,
			Index:      i - baseIndex,
			SizePx:     size,
			SizeRem:    rem,
			LineHeight: lh,
			CSS:        fmt.Sprintf("font-size: %.2fpx; line-height: %.2f;", size, lh),
		})
	}

	apikit.WriteJSON(w, http.StatusOK, typeScaleResponse{
		Base:      float64(base),
		Ratio:     ratio,
		RatioName: ratioName,
		Steps:     out,
		Source:    "local",
		Total:     len(out),
	}, "public, s-maxage=86400")
}
