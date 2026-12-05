"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { LoaderCircle, Search } from "lucide-react"
import { fetchIcons } from "@/lib/media-apis"
import { ICON_LIBRARY } from "@/lib/editor-presets"

const PREFIXES = [
  { id: "", label: "Všetko" },
  { id: "lucide", label: "Lucide" },
  { id: "mdi", label: "MDI" },
  { id: "ph", label: "Phosphor" },
  { id: "tabler", label: "Tabler" },
  { id: "heroicons", label: "Heroicons" },
] as const

export function IconBrowser({
  onInsertSvgIcon,
  onInsertEmoji,
}: {
  onInsertSvgIcon: (icon: { id: string; name: string; svgUrl: string }) => void
  onInsertEmoji: (icon: { label: string; emoji: string }) => void
}) {
  const [query, setQuery] = useState("star")
  const deferredQuery = useDeferredValue(query.trim())
  const [prefix, setPrefix] = useState("")
  const [showEmoji, setShowEmoji] = useState(false)

  const { data, isFetching, isError } = useQuery({
    queryKey: ["iconify", deferredQuery || "star", prefix],
    queryFn: () =>
      fetchIcons({
        q: deferredQuery || "star",
        prefix: prefix || undefined,
        limit: 48,
      }),
    enabled: !showEmoji,
  })

  const emojiItems = ICON_LIBRARY.filter(
    (icon) =>
      !deferredQuery ||
      icon.label.toLowerCase().includes(deferredQuery.toLowerCase()) ||
      icon.emoji.includes(deferredQuery),
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-1">
        <button
          type="button"
          onClick={() => setShowEmoji(false)}
          className={[
            "rounded-lg py-1.5 text-[11px] font-semibold transition",
            !showEmoji
              ? "bg-[var(--panel-2)] text-[var(--fg)]"
              : "text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          Iconify
        </button>
        <button
          type="button"
          onClick={() => setShowEmoji(true)}
          className={[
            "rounded-lg py-1.5 text-[11px] font-semibold transition",
            showEmoji
              ? "bg-[var(--panel-2)] text-[var(--fg)]"
              : "text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          Emoji
        </button>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hľadať ikonu…"
          className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-3 pl-8 text-xs text-[var(--fg)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        />
      </label>

      {!showEmoji && (
        <div className="flex flex-wrap gap-1">
          {PREFIXES.map((p) => (
            <button
              key={p.id || "all"}
              type="button"
              onClick={() => setPrefix(p.id)}
              className={[
                "rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition",
                prefix === p.id
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/40",
              ].join(" ")}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {!showEmoji && (
        <>
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              {data?.source === "iconify" ? "Iconify" : "Fallback"}
            </p>
            {isFetching && (
              <LoaderCircle className="size-3.5 animate-spin text-[var(--muted)]" />
            )}
          </div>
          {isError && (
            <p className="text-[11px] text-[var(--muted)]">Nepodarilo sa načítať ikony.</p>
          )}
          <div className="grid grid-cols-4 gap-2">
            {(data?.icons ?? []).map((icon) => (
              <button
                key={icon.id}
                type="button"
                title={icon.id}
                onClick={() =>
                  onInsertSvgIcon({
                    id: icon.id,
                    name: icon.name,
                    svgUrl: icon.svgUrl,
                  })
                }
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-2 transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={icon.svgUrl}
                  alt={icon.id}
                  className="size-6 object-contain"
                  loading="lazy"
                />
                <span className="w-full truncate text-center text-[9px] text-[var(--muted)]">
                  {icon.name}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {showEmoji && (
        <div className="grid grid-cols-4 gap-2">
          {emojiItems.map((icon) => (
            <button
              key={icon.id}
              type="button"
              title={icon.label}
              onClick={() => onInsertEmoji({ label: icon.label, emoji: icon.emoji })}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--ink)] text-[22px] transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
            >
              <span aria-hidden>{icon.emoji}</span>
              <span className="truncate px-1 text-[9px] text-[var(--muted)]">{icon.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
