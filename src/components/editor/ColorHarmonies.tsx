"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { LoaderCircle } from "lucide-react"
import { fetchColorHarmonies } from "@/lib/media-apis"
import { BRAND_PALETTES } from "@/lib/editor-presets"

export function ColorHarmonies({
  onPickColor,
  onApplyPalette,
}: {
  onPickColor: (hex: string) => void
  onApplyPalette: (colors: string[]) => void
}) {
  const [seed, setSeed] = useState("#E85D04")
  const deferredSeed = useDeferredValue(seed)

  const { data, isFetching } = useQuery({
    queryKey: ["color-harmonies", deferredSeed],
    queryFn: () => fetchColorHarmonies({ hex: deferredSeed }),
  })

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[11px] leading-relaxed text-[var(--muted)]">
          Zvoľ seed farbu — dostaneš harmónie a kontrast. Klik na swatch nastaví výplň.
        </p>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-xs text-[var(--fg)]">
          <input
            type="color"
            value={seed.startsWith("#") ? seed.slice(0, 7) : "#E85D04"}
            onChange={(e) => setSeed(e.target.value)}
            className="size-6 cursor-pointer rounded border-0 bg-transparent"
          />
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            className="w-full bg-transparent font-mono text-[11px] uppercase outline-none"
            spellCheck={false}
          />
          {isFetching && <LoaderCircle className="size-3.5 animate-spin text-[var(--muted)]" />}
        </label>
        {data?.contrast && (
          <p className="mt-2 font-mono text-[10px] text-[var(--muted)]">
            Contrast vs white {data.contrast.ratioOnWhite} · vs black{" "}
            {data.contrast.ratioOnBlack}
            {data.source === "local" ? " · local" : ` · ${data.source}`}
          </p>
        )}
      </div>

      {(data?.harmonies ?? []).map((harmony) => (
        <div key={harmony.mode}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              {harmony.label}
            </p>
            <button
              type="button"
              onClick={() => onApplyPalette(harmony.colors.map((c) => c.hex))}
              className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
            >
              Aplikovať
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {harmony.colors.map((swatch) => (
              <button
                key={`${harmony.mode}-${swatch.hex}`}
                type="button"
                title={swatch.name ? `${swatch.name} · ${swatch.hex}` : swatch.hex}
                onClick={() => onPickColor(swatch.hex)}
                className="aspect-square rounded-lg border border-white/15 transition hover:scale-105"
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        </div>
      ))}

      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Prednastavené palety
        </p>
        <div className="space-y-3">
          {BRAND_PALETTES.map((palette) => (
            <div key={palette.id}>
              <p className="mb-1.5 text-[11px] font-medium text-[var(--fg)]">{palette.name}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {palette.colors.map((color) => (
                  <button
                    key={`${palette.id}-${color}`}
                    type="button"
                    title={color}
                    onClick={() => onPickColor(color)}
                    className="aspect-square rounded-lg border border-white/15 transition hover:scale-105"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onApplyPalette(palette.colors)}
                className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] py-1.5 text-[11px] font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
              >
                Aplikovať paletu
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
