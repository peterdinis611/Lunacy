"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ExternalLink, Image as ImageIcon, LoaderCircle, RefreshCw, Search } from "lucide-react"
import {
  fetchArt,
  fetchAvatars,
  fetchStockPhotos,
  fitMediaSize,
  type ArtItem,
  type AvatarItem,
  type StockPhoto,
} from "@/lib/media-apis"

type MediaMode = "photos" | "art" | "avatars"
type ArtSource = "aic" | "met" | "cma"

function Attribution({
  text,
  href,
}: {
  text: string
  href?: string
}) {
  if (!text) return null
  return (
    <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-[var(--muted)]">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 underline-offset-2 hover:text-[var(--fg)] hover:underline"
        >
          {text}
          <ExternalLink className="size-2.5 shrink-0" />
        </a>
      ) : (
        text
      )}
    </p>
  )
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="aspect-square animate-pulse rounded-lg bg-[var(--ink)]"
        />
      ))}
    </div>
  )
}

export function MediaBrowser({
  onInsertImage,
}: {
  onInsertImage: (item: {
    name: string
    src: string
    w: number
    h: number
    attribution?: string
  }) => void
}) {
  const [mode, setMode] = useState<MediaMode>("photos")
  const [query, setQuery] = useState("design")
  const deferredQuery = useDeferredValue(query.trim() || "design")
  const [artSource, setArtSource] = useState<ArtSource>("aic")
  const [avatarStyle, setAvatarStyle] = useState("avataaars")
  const [avatarNonce, setAvatarNonce] = useState(0)
  const [lastCredit, setLastCredit] = useState<string | null>(null)

  const photosQuery = useQuery({
    queryKey: ["stock-photos", deferredQuery],
    queryFn: () =>
      fetchStockPhotos({ q: deferredQuery, source: "picsum", perPage: 24 }),
    enabled: mode === "photos",
  })

  const artQuery = useQuery({
    queryKey: ["museum-art", deferredQuery, artSource],
    queryFn: () => fetchArt({ q: deferredQuery, source: artSource, limit: 18 }),
    enabled: mode === "art",
  })

  const avatarsQuery = useQuery({
    queryKey: ["dicebear-avatars", avatarStyle, avatarNonce],
    queryFn: () => fetchAvatars({ style: avatarStyle, count: 12 }),
    enabled: mode === "avatars",
  })

  function insertPhoto(photo: StockPhoto) {
    const size = fitMediaSize(photo.w || 1200, photo.h || 800)
    setLastCredit(photo.attribution)
    onInsertImage({
      name: photo.alt || photo.photographer || "Photo",
      src: photo.src,
      ...size,
      attribution: photo.attribution,
    })
  }

  function insertArt(item: ArtItem) {
    const size = fitMediaSize(item.w || 900, item.h || 900)
    setLastCredit(item.attribution)
    onInsertImage({
      name: item.title || "Artwork",
      src: item.src,
      ...size,
      attribution: item.attribution,
    })
  }

  function insertAvatar(item: AvatarItem) {
    setLastCredit(`DiceBear · ${item.style}`)
    onInsertImage({
      name: item.label,
      src: item.src,
      w: 160,
      h: 160,
      attribution: `Avatar by DiceBear (${item.style})`,
    })
  }

  const modes: { id: MediaMode; label: string }[] = [
    { id: "photos", label: "Stock" },
    { id: "art", label: "Múzeá" },
    { id: "avatars", label: "Avatary" },
  ]

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-1">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={[
              "rounded-lg py-1.5 text-[11px] font-semibold transition",
              mode === m.id
                ? "bg-[var(--panel-2)] text-[var(--fg)] shadow-sm"
                : "text-[var(--muted)] hover:text-[var(--fg)]",
            ].join(" ")}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode !== "avatars" && (
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === "art" ? "Hľadať dielo…" : "Hľadať fotku…"}
            className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-3 pl-8 text-xs text-[var(--fg)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
          />
        </label>
      )}

      {mode === "art" && (
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["aic", "Art Institute"],
              ["met", "The Met"],
              ["cma", "Cleveland"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setArtSource(id)}
              className={[
                "rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition",
                artSource === id
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/40",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {mode === "avatars" && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {(avatarsQuery.data?.styles ?? [{ id: "avataaars", label: "Avataaars" }]).map(
              (style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setAvatarStyle(style.id)}
                  className={[
                    "rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition",
                    avatarStyle === style.id
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/40",
                  ].join(" ")}
                >
                  {style.label}
                </button>
              ),
            )}
          </div>
          <button
            type="button"
            onClick={() => setAvatarNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
          >
            <RefreshCw className="size-3" />
            Nová sada
          </button>
        </div>
      )}

      {mode === "photos" && photosQuery.isFetching && <GridSkeleton />}
      {mode === "photos" && photosQuery.data?.error && (
        <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--ink)] p-3 text-[11px] leading-relaxed text-[var(--muted)]">
          {photosQuery.data.error}
        </div>
      )}
      {mode === "photos" && !photosQuery.isFetching && (photosQuery.data?.photos.length ?? 0) > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {photosQuery.data!.photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              title={photo.attribution}
              onClick={() => insertPhoto(photo)}
              className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)] transition hover:border-[var(--accent)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.thumb || photo.src}
                alt={photo.alt || photo.photographer}
                className="size-full object-cover transition group-hover:scale-[1.03]"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {mode === "art" && artQuery.isFetching && <GridSkeleton />}
      {mode === "art" && artQuery.data?.error && (
        <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--ink)] p-3 text-[11px] text-[var(--muted)]">
          {artQuery.data.error}
        </div>
      )}
      {mode === "art" && !artQuery.isFetching && (artQuery.data?.items.length ?? 0) > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {artQuery.data!.items.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.attribution}
              onClick={() => insertArt(item)}
              className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)] transition hover:border-[var(--accent)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.thumb || item.src}
                alt={item.title}
                className="size-full object-cover transition group-hover:scale-[1.03]"
                loading="lazy"
              />
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-1 text-[9px] text-white">
                {item.title}
              </span>
            </button>
          ))}
        </div>
      )}

      {mode === "avatars" && avatarsQuery.isFetching && <GridSkeleton />}
      {mode === "avatars" && !avatarsQuery.isFetching && (avatarsQuery.data?.avatars.length ?? 0) > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {avatarsQuery.data!.avatars.map((avatar) => (
            <button
              key={avatar.id}
              type="button"
              title={avatar.label}
              onClick={() => insertAvatar(avatar)}
              className="aspect-square overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--ink)] p-1.5 transition hover:border-[var(--accent)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatar.src}
                alt={avatar.label}
                className="size-full object-contain"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {(photosQuery.isError || artQuery.isError || avatarsQuery.isError) && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-[11px] text-[var(--muted)]">
          <ImageIcon className="size-3.5 shrink-0" />
          Nepodarilo sa načítať médiá.
        </div>
      )}

      {(photosQuery.isFetching || artQuery.isFetching || avatarsQuery.isFetching) && (
        <p className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--muted)]">
          <LoaderCircle className="size-3 animate-spin" />
          Načítavam…
        </p>
      )}

      {lastCredit && <Attribution text={lastCredit} />}

      {mode === "photos" && photosQuery.data?.source && photosQuery.data.source !== "none" && (
        <p className="font-mono text-[10px] text-[var(--muted)]">
          Zdroj: {photosQuery.data.source}
        </p>
      )}
      {mode === "art" && artQuery.data?.source && artQuery.data.source !== "none" && (
        <p className="font-mono text-[10px] text-[var(--muted)]">
          Zdroj:{" "}
          {artQuery.data.source === "aic"
            ? "Art Institute of Chicago"
            : artQuery.data.source === "cma"
              ? "Cleveland Museum of Art"
              : "The Met"}{" "}
          · public domain
        </p>
      )}
    </div>
  )
}
