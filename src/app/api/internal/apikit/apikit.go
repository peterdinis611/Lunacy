package apikit

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"
)

type ErrorBody struct {
	Error   string            `json:"error"`
	Code    string            `json:"code,omitempty"`
	Details map[string]string `json:"details,omitempty"`
}

func WriteJSON(w http.ResponseWriter, status int, payload any, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if cache != "" {
		w.Header().Set("Cache-Control", cache)
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func WriteError(w http.ResponseWriter, status int, code, message string, details map[string]string) {
	WriteJSON(w, status, ErrorBody{
		Error:   message,
		Code:    code,
		Details: details,
	}, "no-store")
}

func RequireMethod(w http.ResponseWriter, r *http.Request, methods ...string) bool {
	for _, m := range methods {
		if r.Method == m {
			return true
		}
	}
	allowed := strings.Join(methods, ", ")
	w.Header().Set("Allow", allowed)
	WriteError(w, http.StatusMethodNotAllowed, "method_not_allowed",
		fmt.Sprintf("Method %s not allowed. Use: %s", r.Method, allowed), nil)
	return false
}

func QueryString(r *http.Request, key string, maxLen int) (string, error) {
	v := strings.TrimSpace(r.URL.Query().Get(key))
	if maxLen > 0 && utf8.RuneCountInString(v) > maxLen {
		return "", fmt.Errorf("%s must be at most %d characters", key, maxLen)
	}
	return v, nil
}

func QueryInt(r *http.Request, key string, fallback, min, max int) (int, error) {
	raw := strings.TrimSpace(r.URL.Query().Get(key))
	if raw == "" {
		return fallback, nil
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return 0, fmt.Errorf("%s must be an integer", key)
	}
	if n < min || n > max {
		return 0, fmt.Errorf("%s must be between %d and %d", key, min, max)
	}
	return n, nil
}

func QueryIntClamp(r *http.Request, key string, fallback, min, max int) int {
	n, err := QueryInt(r, key, fallback, min, max)
	if err != nil {
		raw := strings.TrimSpace(r.URL.Query().Get(key))
		if raw == "" {
			return fallback
		}
		v, convErr := strconv.Atoi(raw)
		if convErr != nil {
			return fallback
		}
		if v < min {
			return min
		}
		if v > max {
			return max
		}
		return v
	}
	return n
}

func QueryEnum(r *http.Request, key, fallback string, allowed []string) (string, error) {
	v := strings.TrimSpace(r.URL.Query().Get(key))
	if v == "" {
		return fallback, nil
	}
	for _, a := range allowed {
		if strings.EqualFold(a, v) {
			return a, nil
		}
	}
	return "", fmt.Errorf("%s must be one of: %s", key, strings.Join(allowed, ", "))
}

func NormalizeHex(raw string) (string, bool) {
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
	return "#" + strings.ToUpper(h), true
}

func Strict(r *http.Request) bool {
	v := strings.TrimSpace(r.URL.Query().Get("strict"))
	return v == "1" || strings.EqualFold(v, "true")
}
