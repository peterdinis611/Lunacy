"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { LoaderCircle, Quote, RefreshCw, Search } from "lucide-react"
import { fetchQuotes, type QuoteItem } from "@/lib/media-apis"

export function QuotesBrowser({
  onInsert,
}: {
  onInsert: (quote: QuoteItem) => void
}) {
  const [query, setQuery] = useState("")
  const [nonce, setNonce] = useState(0)
  const deferredQuery = useDeferredValue(query.trim())

  const quotes = useQuery({
    queryKey: ["quotes", deferredQuery, nonce],
    queryFn: () =>
      fetchQuotes({
        q: deferredQuery || undefined,
        limit: 10,
      }),
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Citáty
        </p>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--line)] px-2 py-1 text-[10px] text-[var(--muted)] transition hover:border-[var(--accent)]/50 hover:text-[var(--fg)]"
        >
          <RefreshCw className="size-3" />
          Obnoviť
        </button>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hľadať citát…"
          className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-3 pl-8 text-xs text-[var(--fg)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        />
      </label>

      {quotes.isFetching && (
        <p className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--muted)]">
          <LoaderCircle className="size-3 animate-spin" />
          Načítavam…
        </p>
      )}

      <div className="space-y-2">
        {(quotes.data?.quotes ?? []).map((quote) => (
          <button
            key={`${quote.id}-${nonce}`}
            type="button"
            onClick={() => onInsert(quote)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
          >
            <p className="flex gap-2 text-sm leading-snug text-[var(--fg)]">
              <Quote className="mt-0.5 size-3.5 shrink-0 text-[#ffb020]" />
              <span className="italic">„{quote.text}“</span>
            </p>
            <span className="mt-2 block font-mono text-[9px] text-[var(--muted)]">
              — {quote.author}
            </span>
          </button>
        ))}
      </div>

      {quotes.data?.source && (
        <p className="font-mono text-[10px] text-[var(--muted)]">
          Zdroj: {quotes.data.source}
        </p>
      )}
    </div>
  )
}
