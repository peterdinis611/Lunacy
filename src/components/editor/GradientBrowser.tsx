"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { LoaderCircle, Search } from "lucide-react"
import { fetchGradients, type GradientItem } from "@/lib/media-apis"
import { BACKGROUND_GRADIENTS } from "@/lib/editor-presets"

export function GradientBrowser({
  activeCss,
  onPick,
}: {
  activeCss?: string
  onPick: (item: { fill: string; gradient?: string; name: string }) => void
}) {
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query.trim())

  const remote = useQuery({
    queryKey: ["ui-gradients", deferredQuery],
    queryFn: () => fetchGradients({ q: deferredQuery, limit: 36 }),
  })

  const presets = BACKGROUND_GRADIENTS.filter((bg) => bg.gradient)
  const remoteItems = remote.data?.gradients ?? []

  function pickRemote(item: GradientItem) {
    onPick({ fill: item.fill, gradient: item.css, name: item.name })
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Studio presets
        </p>
        <div className="grid grid-cols-2 gap-2">
          {presets.map((bg) => (
            <button
              key={bg.id}
              type="button"
              onClick={() =>
                onPick({ fill: bg.fill, gradient: bg.gradient, name: bg.name })
              }
              className={[
                "group overflow-hidden rounded-xl border text-left transition hover:border-[var(--accent)]",
                activeCss === bg.gradient
                  ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/40"
                  : "border-[var(--line)]",
              ].join(" ")}
            >
              <div
                className="h-14 w-full"
                style={{ background: bg.gradient ?? bg.fill }}
              />
              <div className="bg-[var(--ink)] px-2 py-1.5 text-[10px] font-medium text-[var(--fg)]">
                {bg.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          uiGradients
        </p>
        <label className="relative mb-2.5 block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hľadať gradient…"
            className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-3 pl-8 text-xs text-[var(--fg)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
          />
        </label>

        {remote.isFetching && (
          <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] text-[var(--muted)]">
            <LoaderCircle className="size-3 animate-spin" />
            Načítavam knižnicu…
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          {remoteItems.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.colors.join(" → ")}
              onClick={() => pickRemote(item)}
              className={[
                "group overflow-hidden rounded-xl border text-left transition hover:border-[var(--accent)]",
                activeCss === item.css
                  ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/40"
                  : "border-[var(--line)]",
              ].join(" ")}
            >
              <div className="h-14 w-full" style={{ background: item.css }} />
              <div className="truncate bg-[var(--ink)] px-2 py-1.5 text-[10px] font-medium text-[var(--fg)]">
                {item.name}
              </div>
            </button>
          ))}
        </div>

        {remote.data?.source && (
          <p className="mt-2 font-mono text-[10px] text-[var(--muted)]">
            Zdroj: {remote.data.source}
            {remote.data.total ? ` · ${remote.data.total} celkom` : ""}
          </p>
        )}
      </div>
    </div>
  )
}
