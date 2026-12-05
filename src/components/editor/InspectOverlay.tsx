"use client"

import { useDesignStore } from "@/store/design-store"
import { distanceBetween } from "@/lib/path-geometry"
import { selectionToCss, selectionToTailwind } from "@/lib/export-pipeline"

export function InspectOverlay() {
  const tool = useDesignStore((s) => s.tool)
  const file = useDesignStore((s) => s.activeFile())
  const selected = useDesignStore((s) => s.selectedShape())
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)

  if (tool !== "inspect" || !selected || !file || selected.type === "frame") {
    return null
  }

  const others = file.shapes.filter(
    (s) => s.id !== selected.id && s.type !== "frame" && (s.visible ?? true),
  )
  const nearest = others
    .map((s) => ({ s, d: distanceBetween(selected, s) }))
    .sort(
      (a, b) =>
        a.d.gapX + a.d.gapY - (b.d.gapX + b.d.gapY),
    )[0]

  const css = selectionToCss([selected], file.tokens)
  const tw = selectionToTailwind([selected], file.tokens)

  return (
    <>
      {nearest && (
        <div
          className="pointer-events-none absolute z-50 font-mono text-[10px] text-[var(--accent-2)]"
          style={{
            left:
              ((selected.x + nearest.s.x) / 2) * zoom +
              panX,
            top: selected.y * zoom + panY - 16,
          }}
        >
          ↔ {Math.round(nearest.d.gapX)}px · ↕ {Math.round(nearest.d.gapY)}px
        </div>
      )}
      <div className="pointer-events-auto absolute right-3 bottom-3 z-50 max-w-xs rounded-xl border border-[var(--line-strong)] bg-[var(--panel)]/95 p-3 shadow-xl backdrop-blur">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Inspect · {selected.name}
        </p>
        <p className="mb-2 font-mono text-[10px] text-[var(--muted)]">
          {Math.round(selected.w)}×{Math.round(selected.h)} · x
          {Math.round(selected.x)} y{Math.round(selected.y)}
        </p>
        <pre className="max-h-28 overflow-auto rounded-lg bg-[var(--ink)] p-2 text-[9px] text-[var(--fg)]">
          {css}
        </pre>
        <pre className="mt-2 max-h-20 overflow-auto rounded-lg bg-[var(--ink)] p-2 text-[9px] text-[var(--muted)]">
          {tw}
        </pre>
        <button
          type="button"
          className="mt-2 w-full rounded-lg border border-[var(--line)] py-1.5 text-[10px]"
          onClick={() => void navigator.clipboard.writeText(css)}
        >
          Copy CSS
        </button>
      </div>
    </>
  )
}
