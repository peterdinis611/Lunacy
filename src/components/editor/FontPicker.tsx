"use client"

import { useDeferredValue, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Check, LoaderCircle, Search, Type } from "lucide-react"
import {
  FALLBACK_GOOGLE_FONTS,
  fontFamilyCss,
  loadGoogleFont,
  type GoogleFontsResponse,
} from "@/lib/google-fonts"
import { FONT_OPTIONS } from "@/lib/editor-presets"

async function fetchGoogleFonts(query: string): Promise<GoogleFontsResponse> {
  const params = new URLSearchParams()
  if (query) params.set("q", query)
  const res = await fetch(`/api/google-fonts?${params.toString()}`)
  if (!res.ok) throw new Error("Google Fonts request failed")
  return res.json()
}

export function FontPicker({
  value,
  onChange,
  compact = false,
}: {
  value?: string
  onChange: (fontFamily: string) => void
  compact?: boolean
}) {
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query.trim())

  const { data, isFetching, isError } = useQuery({
    queryKey: ["google-fonts", deferredQuery],
    queryFn: () => fetchGoogleFonts(deferredQuery),
  })

  const fonts = data?.fonts?.length ? data.fonts : FALLBACK_GOOGLE_FONTS
  const localFonts = useMemo(
    () =>
      FONT_OPTIONS.filter((f) =>
        !deferredQuery
          ? true
          : f.label.toLowerCase().includes(deferredQuery.toLowerCase()),
      ),
    [deferredQuery],
  )

  function pick(family: string, loadRemote = true) {
    if (loadRemote) loadGoogleFont(family)
    onChange(loadRemote ? fontFamilyCss(family) : family)
  }

  const currentLabel = value?.replace(/^"|"$/g, "").split(",")[0]?.replace(/"/g, "") ?? "Outfit"

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Google Fonts
          </p>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {data?.source === "google-api"
              ? "API"
              : data?.source === "metadata"
                ? "metadata"
                : "fallback"}
            {isFetching ? " · …" : ""}
          </span>
        </div>
      )}

      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hľadať font…"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-3 pl-8 text-xs text-[var(--fg)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        />
      </label>

      <div className="rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 py-1.5 text-[11px] text-[var(--muted)]">
        Aktívne: <span className="font-medium text-[var(--fg)]">{currentLabel}</span>
      </div>

      {isError && (
        <p className="text-[11px] text-[var(--warn)]">
          Request na Google Fonts zlyhal — používam lokálny fallback.
        </p>
      )}

      <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
        {localFonts.length > 0 && (
          <div className="mb-2">
            <p className="mb-1 px-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--muted)]">
              Lokálne
            </p>
            {localFonts.map((font) => {
              const active = value === font.value
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => pick(font.value, false)}
                  className={[
                    "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition",
                    active
                      ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "text-[var(--fg)] hover:bg-[var(--panel-2)]",
                  ].join(" ")}
                  style={{ fontFamily: font.value }}
                >
                  <span>{font.label}</span>
                  {active ? <Check className="size-3.5" /> : null}
                </button>
              )
            })}
          </div>
        )}

        <p className="mb-1 px-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--muted)]">
          Google
        </p>
        {isFetching && fonts.length === 0 ? (
          <div className="flex items-center gap-2 px-2 py-3 text-xs text-[var(--muted)]">
            <LoaderCircle className="size-3.5 animate-spin" />
            Načítavam fonty…
          </div>
        ) : (
          fonts.slice(0, compact ? 24 : 48).map((font) => {
            const css = fontFamilyCss(font.family)
            const active =
              value === css ||
              value?.includes(`"${font.family}"`) ||
              value?.startsWith(font.family)
            return (
              <button
                key={font.family}
                type="button"
                onMouseEnter={() => loadGoogleFont(font.family)}
                onFocus={() => loadGoogleFont(font.family)}
                onClick={() => pick(font.family, true)}
                className={[
                  "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition",
                  active
                    ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "text-[var(--fg)] hover:bg-[var(--panel-2)]",
                ].join(" ")}
              >
                <span className="min-w-0 truncate" style={{ fontFamily: css }}>
                  <Type className="mr-1.5 inline size-3 opacity-50" />
                  {font.family}
                </span>
                <span className="shrink-0 font-mono text-[9px] text-[var(--muted)]">
                  {font.category}
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
