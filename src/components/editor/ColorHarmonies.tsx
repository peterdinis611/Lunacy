"use client"

import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useMutation, useQuery as useConvexQuery } from "convex/react"
import { LoaderCircle, Trash2 } from "lucide-react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { fetchColorHarmonies } from "@/lib/media-apis"
import { BRAND_PALETTES } from "@/lib/editor-presets"
import { useDesignStore } from "@/store/design-store"
import { loadGoogleFont } from "@/lib/google-fonts"

export function ColorHarmonies({
  onPickColor,
  onApplyPalette,
}: {
  onPickColor: (hex: string) => void
  onApplyPalette: (colors: string[]) => void
}) {
  const [seed, setSeed] = useState("#E85D04")
  const deferredSeed = useDeferredValue(seed)
  const assets = useConvexQuery(api.assets.list, {})
  const createAsset = useMutation(api.assets.create)
  const removeAsset = useMutation(api.assets.remove)
  const addShape = useDesignStore((s) => s.addShape)
  const importPaletteAsTokens = useDesignStore((s) => s.importPaletteAsTokens)
  const file = useDesignStore((s) => s.activeFile())
  const orgs = useConvexQuery(api.orgs.listMine)
  const setDefaultTokens = useMutation(api.orgs.setDefaultTokens)
  const teamOrgId = file?.orgId ?? orgs?.[0]?.id

  const { data, isFetching } = useQuery({
    queryKey: ["color-harmonies", deferredSeed],
    queryFn: () => fetchColorHarmonies({ hex: deferredSeed }),
  })

  const palettes = (assets ?? []).filter((a) => a.kind === "palette")
  const fonts = (assets ?? []).filter((a) => a.kind === "font")
  const logos = (assets ?? []).filter((a) => a.kind === "logo")

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[11px] leading-relaxed text-[var(--muted)]">
          Pick a seed color — get harmonies and contrast. Click a swatch to set fill.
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
              Apply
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
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Saved brand assets
          </p>
          <button
            type="button"
            onClick={() =>
              void createAsset({
                kind: "palette",
                name: `Palette ${palettes.length + 1}`,
                data: {
                  colors: (data?.harmonies?.[0]?.colors ?? []).map((c) => c.hex).slice(0, 5),
                },
              })
            }
            className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[10px] hover:border-[var(--accent)]/50"
          >
            Save current
          </button>
        </div>
        {teamOrgId ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                void createAsset({
                  kind: "palette",
                  name: `Team palette ${palettes.length + 1}`,
                  orgId: teamOrgId as Id<"orgs">,
                  data: {
                    colors: (data?.harmonies?.[0]?.colors ?? [])
                      .map((c) => c.hex)
                      .slice(0, 5),
                  },
                })
              }
              className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[10px] hover:border-[var(--accent)]/50"
            >
              Save to team kit
            </button>
            <button
              type="button"
              onClick={() =>
                void setDefaultTokens({
                  orgId: teamOrgId as Id<"orgs">,
                  tokens: file?.tokens ?? [],
                })
              }
              className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[10px] hover:border-[var(--accent)]/50"
            >
              Use file tokens as team default
            </button>
          </div>
        ) : null}
        <div className="space-y-2">
          {palettes.map((asset) => {
            const data = asset.data as { colors?: string[] }
            const colors = data.colors ?? []
            return (
              <div
                key={asset.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-2"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium">{asset.name}</p>
                  <button
                    type="button"
                    onClick={() => void removeAsset({ id: asset.id as Id<"assets"> })}
                    className="text-[var(--muted)] hover:text-[var(--accent)]"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {colors.map((color) => (
                    <button
                      key={`${asset.id}-${color}`}
                      type="button"
                      onClick={() => onPickColor(color)}
                      className="aspect-square rounded-md border border-white/15"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex gap-1">
                  <button
                    type="button"
                    onClick={() => onApplyPalette(colors)}
                    className="flex-1 rounded-lg border border-[var(--line)] py-1 text-[10px]"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => importPaletteAsTokens(asset.name, colors)}
                    className="flex-1 rounded-lg border border-[var(--line)] py-1 text-[10px]"
                  >
                    → Tokens
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
              Pinned fonts
            </p>
            <button
              type="button"
              onClick={() =>
                void createAsset({
                  kind: "font",
                  name: "Syne",
                  data: { family: "Syne", weights: [400, 700] },
                })
              }
              className="rounded-md border border-[var(--line)] px-2 py-0.5 text-[10px]"
            >
              Pin Syne
            </button>
          </div>
          {fonts.map((asset) => {
            const data = asset.data as { family?: string }
            const family = String(data.family ?? asset.name)
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => {
                  loadGoogleFont(family)
                  const selected = useDesignStore.getState().selectedShape()
                  if (selected?.type === "text") {
                    useDesignStore
                      .getState()
                      .updateShape(
                        selected.id,
                        { fontFamily: `"${family}", sans-serif` },
                        true,
                      )
                  }
                }}
                className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] px-2 py-1.5 text-left text-[11px]"
                style={{ fontFamily: `"${family}", sans-serif` }}
              >
                {family}
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation()
                    void removeAsset({ id: asset.id as Id<"assets"> })
                  }}
                  className="text-[var(--muted)]"
                >
                  <Trash2 className="size-3" />
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-3 space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Logos
          </p>
          <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[var(--line-strong)] px-3 py-3 text-[11px] text-[var(--muted)] hover:border-[var(--accent)]/50">
            Upload logo
            <input
              type="file"
              accept="image/*,.svg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = () => {
                  const src = String(reader.result ?? "")
                  if (!src) return
                  void createAsset({
                    kind: "logo",
                    name: file.name,
                    data: { src, w: 160, h: 160 },
                  })
                }
                reader.readAsDataURL(file)
              }}
            />
          </label>
          {logos.map((asset) => {
            const data = asset.data as { src?: string; w?: number; h?: number }
            const src = String(data.src ?? "")
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() =>
                  addShape({
                    type: "image",
                    name: asset.name,
                    src,
                    w: Number(data.w ?? 160),
                    h: Number(data.h ?? 160),
                    fill: "transparent",
                  })
                }
                className="flex w-full items-center gap-2 rounded-lg border border-[var(--line)] p-2 text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="size-8 rounded object-contain" />
                <span className="flex-1 truncate text-[11px]">{asset.name}</span>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation()
                    void removeAsset({ id: asset.id as Id<"assets"> })
                  }}
                >
                  <Trash2 className="size-3 text-[var(--muted)]" />
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Preset palettes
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
                Apply paletu
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
