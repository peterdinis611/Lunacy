package route

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

type quoteItem struct {
	ID     string   `json:"id"`
	Text   string   `json:"text"`
	Author string   `json:"author"`
	Tags   []string `json:"tags,omitempty"`
	Length int      `json:"length,omitempty"`
}

type quotesResponse struct {
	Quotes []quoteItem `json:"quotes"`
	Source string      `json:"source"`
	Total  int         `json:"total"`
	Error  string      `json:"error,omitempty"`
}

var quotesHTTP = &http.Client{Timeout: 10 * time.Second}

var fallbackQuotes = []quoteItem{
	{ID: "local-1", Text: "Less, but better.", Author: "Dieter Rams", Tags: []string{"design"}},
	{ID: "local-2", Text: "Design is intelligence made visible.", Author: "Alina Wheeler", Tags: []string{"design"}},
	{ID: "local-3", Text: "Simplicity is the ultimate sophistication.", Author: "Leonardo da Vinci", Tags: []string{"wisdom"}},
	{ID: "local-4", Text: "Good design is obvious. Great design is transparent.", Author: "Joe Sparano", Tags: []string{"design"}},
	{ID: "local-5", Text: "Creativity is intelligence having fun.", Author: "Albert Einstein", Tags: []string{"creativity"}},
	{ID: "local-6", Text: "Make it simple, but significant.", Author: "Don Draper", Tags: []string{"design"}},
	{ID: "local-7", Text: "Art is the signature of civilizations.", Author: "Beverly Sills", Tags: []string{"art"}},
	{ID: "local-8", Text: "Imagination is the beginning of creation.", Author: "George Bernard Shaw", Tags: []string{"creativity"}},
}

func writeQuotesJSON(w http.ResponseWriter, status int, payload quotesResponse, cache string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", cache)
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func fetchDummyJSON(query string, limit, skip int) ([]quoteItem, int, bool) {
	var endpoint string
	if query != "" {
		endpoint = fmt.Sprintf(
			"https://dummyjson.com/quotes/search?q=%s&limit=%d&skip=%d",
			url.QueryEscape(query), limit, skip,
		)
	} else {
		endpoint = fmt.Sprintf("https://dummyjson.com/quotes?limit=%d&skip=%d", limit, skip)
	}

	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, 0, false
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "lunacy-editor/1.0")

	res, err := quotesHTTP.Do(req)
	if err != nil {
		return nil, 0, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, 0, false
	}

	var data struct {
		Quotes []struct {
			ID     int    `json:"id"`
			Quote  string `json:"quote"`
			Author string `json:"author"`
		} `json:"quotes"`
		Total int `json:"total"`
	}
	if err := json.NewDecoder(res.Body).Decode(&data); err != nil {
		return nil, 0, false
	}
	items := make([]quoteItem, 0, len(data.Quotes))
	for _, row := range data.Quotes {
		if row.Quote == "" {
			continue
		}
		items = append(items, quoteItem{
			ID:     fmt.Sprintf("dj-%d", row.ID),
			Text:   row.Quote,
			Author: row.Author,
			Length: len(row.Quote),
		})
	}
	return items, data.Total, len(items) > 0
}

func fetchZenQuotes(limit int) ([]quoteItem, int, bool) {
	req, err := http.NewRequest(http.MethodGet, "https://zenquotes.io/api/quotes", nil)
	if err != nil {
		return nil, 0, false
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "lunacy-editor/1.0")

	res, err := quotesHTTP.Do(req)
	if err != nil {
		return nil, 0, false
	}
	defer res.Body.Close()
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		return nil, 0, false
	}

	var rows []struct {
		Q string `json:"q"`
		A string `json:"a"`
		C string `json:"c"`
	}
	if err := json.NewDecoder(res.Body).Decode(&rows); err != nil {
		return nil, 0, false
	}
	if len(rows) == 0 {
		return nil, 0, false
	}
	if limit > 0 && len(rows) > limit {
		rows = rows[:limit]
	}
	items := make([]quoteItem, 0, len(rows))
	for i, row := range rows {
		if row.Q == "" {
			continue
		}
		items = append(items, quoteItem{
			ID:     fmt.Sprintf("zen-%d", i),
			Text:   row.Q,
			Author: row.A,
			Length: len(row.Q),
		})
	}
	return items, len(items), len(items) > 0
}

func GET(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit < 1 || limit > 24 {
		limit = 12
	}
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	skip := (page - 1) * limit

	var items []quoteItem
	var total int
	source := "dummyjson"

	if fetched, count, ok := fetchDummyJSON(q, limit, skip); ok {
		items = fetched
		total = count
	} else if fetched, count, ok := fetchZenQuotes(limit); ok {
		items = fetched
		total = count
		source = "zenquotes"
		if q != "" {
			filtered := make([]quoteItem, 0, len(items))
			needle := strings.ToLower(q)
			for _, item := range items {
				hay := strings.ToLower(item.Text + " " + item.Author)
				if strings.Contains(hay, needle) {
					filtered = append(filtered, item)
				}
			}
			if len(filtered) > 0 {
				items = filtered
			}
		}
	} else {
		items = fallbackQuotes
		if len(items) > limit {
			items = items[:limit]
		}
		total = len(fallbackQuotes)
		source = "fallback"
	}

	writeQuotesJSON(w, http.StatusOK, quotesResponse{
		Quotes: items,
		Source: source,
		Total:  total,
	}, "public, s-maxage=900, stale-while-revalidate=86400")
}
