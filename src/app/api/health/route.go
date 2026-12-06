package route

import (
	"net/http"
	"runtime"
	"time"

	"github.com/peterdinis/lunacy/src/app/api/internal/apikit"
)

var startedAt = time.Now().UTC()

func GET(w http.ResponseWriter, r *http.Request) {
	if !apikit.RequireMethod(w, r, http.MethodGet, http.MethodHead) {
		return
	}

	apikit.WriteJSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"service":   "lunacy-api",
		"version":   "1",
		"uptimeSec": int(time.Since(startedAt).Seconds()),
		"go":        runtime.Version(),
		"time":      time.Now().UTC().Format(time.RFC3339),
	}, "no-store")
}
