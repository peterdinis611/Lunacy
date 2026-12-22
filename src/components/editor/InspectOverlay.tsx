"use client"

import { useMemo, useState } from "react"
import { useDesignStore } from "@/store/design-store"
import { distanceBetween } from "@/lib/path-geometry"
import { selectionToCss, selectionToTailwind, fileTokensCss } from "@/lib/export-pipeline"
import type { Shape } from "@/lib/types"

function boardInsets(shape: Shape, board: Shape) {
  return {
    left: Math.round(shape.x - board.x),
    right: Math.round(board.x + board.w - (shape.x + shape.w)),
    top: Math.round(shape.y - board.y),
    bottom: Math.round(board.y + board.h - (shape.y + shape.h)),
  }
}

export function InspectOverlay() {
  const tool = useDesignStore((s) => s.tool)
  const file = useDesignStore((s) => s.activeFile())
  const selected = useDesignStore((s) => s.selectedShape())
  const board = useDesignStore((s) => s.activeBoard())
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const [hoverId, setHoverId] = useState<string | null>(null)

  const hover = file?.shapes.find((s) => s.id === hoverId) ?? null
  const focus = selected && selected.type !== "frame" ? selected : hover

  const neighbors = useMemo(() => {
    if (!file || !focus) return []
    return file.shapes
      .filter(
        (s) =>
          s.id !== focus.id &&
          s.type !== "frame" &&
          (s.visible ?? true) &&
          (!board ||
            !(
              s.x + s.w < board.x ||
              s.y + s.h < board.y ||
              s.x > board.x + board.w ||
              s.y > board.y + board.h
            )),
      )
      .map((s) => ({ s, d: distanceBetween(focus, s) }))
      .sort((a, b) => a.d.gapX + a.d.gapY - (b.d.gapX + b.d.gapY))
      .slice(0, 3)
  }, [file, focus, board])

  if (tool !== "inspect" || !file) return null

  const css = focus ? selectionToCss([focus], file.tokens, file.tokenMode) : ""
  const tw = focus ? selectionToTailwind([focus], file.tokens, file.tokenMode) : ""
  const tokenCss = fileTokensCss(file)
  const insets = focus && board ? boardInsets(focus, board) : null

  return (
    <>
      <div
        className="absolute inset-0 z-40"
        onPointerMove={(e) => {
          const root = (e.currentTarget as HTMLElement).getBoundingClientRect()
          const wx = (e.clientX - root.left - panX) / zoom
          const wy = (e.clientY - root.top - panY) / zoom
          const hit = [...file.shapes]
            .reverse()
            .find(
              (s) =>
                s.type !== "frame" &&
                (s.visible ?? true) &&
                wx >= s.x &&
                wy >= s.y &&
                wx <= s.x + s.w &&
                wy <= s.y + s.h,
            )
          setHoverId(hit?.id ?? null)
        }}
      />

      {focus && (
        <div
          className="pointer-events-none absolute z-50 border border-dashed border-[var(--accent-2)]"
          style={{
            left: focus.x * zoom + panX,
            top: focus.y * zoom + panY,
            width: focus.w * zoom,
            height: focus.h * zoom,
          }}
        >
          <span className="absolute -top-5 left-0 font-mono text-[10px] text-[var(--accent-2)]">
            {Math.round(focus.w)} × {Math.round(focus.h)}
          </span>
        </div>
      )}

      {focus &&
        neighbors.map(({ s, d }) => (
          <div
            key={s.id}
            className="pointer-events-none absolute z-50 font-mono text-[10px] text-[var(--accent-2)]"
            style={{
              left: ((focus.x + s.x) / 2) * zoom + panX,
              top: ((focus.y + s.y) / 2) * zoom + panY - 16,
            }}
          >
            ↔ {Math.round(d.gapX)}px · ↕ {Math.round(d.gapY)}px
          </div>
        ))}

      {focus && board && insets && (
        <>
          <div
            className="pointer-events-none absolute z-50 h-px bg-[var(--accent)]/70"
            style={{
              left: board.x * zoom + panX,
              top: (focus.y + focus.h / 2) * zoom + panY,
              width: Math.max(0, insets.left) * zoom,
            }}
          />
          <div
            className="pointer-events-none absolute z-50 font-mono text-[10px] text-[var(--accent)]"
            style={{
              left: (board.x + insets.left / 2) * zoom + panX,
              top: (focus.y + focus.h / 2) * zoom + panY - 14,
            }}
          >
            {insets.left}
          </div>
          <div
            className="pointer-events-none absolute z-50 w-px bg-[var(--accent)]/70"
            style={{
              left: (focus.x + focus.w / 2) * zoom + panX,
              top: board.y * zoom + panY,
              height: Math.max(0, insets.top) * zoom,
            }}
          />
          <div
            className="pointer-events-none absolute z-50 font-mono text-[10px] text-[var(--accent)]"
            style={{
              left: (focus.x + focus.w / 2) * zoom + panX + 4,
              top: (board.y + insets.top / 2) * zoom + panY,
            }}
          >
            {insets.top}
          </div>
        </>
      )}

      <div className="pointer-events-auto absolute right-3 bottom-3 z-50 max-w-xs rounded-xl border border-[var(--line-strong)] bg-[var(--panel)]/95 p-3 shadow-xl backdrop-blur">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Inspect · {focus?.name ?? "Hover a layer"}
        </p>
        {focus ? (
          <>
            <p className="mb-2 font-mono text-[10px] text-[var(--muted)]">
              {Math.round(focus.w)}×{Math.round(focus.h)} · x
              {Math.round(focus.x)} y{Math.round(focus.y)}
              {insets
                ? ` · pad ${insets.left}/${insets.top}/${insets.right}/${insets.bottom}`
                : ""}
            </p>
            <pre className="max-h-28 overflow-auto rounded-lg bg-[var(--ink)] p-2 text-[9px] text-[var(--fg)]">
              {css}
            </pre>
            <pre className="mt-2 max-h-20 overflow-auto rounded-lg bg-[var(--ink)] p-2 text-[9px] text-[var(--muted)]">
              {tw}
            </pre>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                className="rounded-lg border border-[var(--line)] py-1.5 text-[10px]"
                onClick={() => void navigator.clipboard.writeText(css)}
              >
                Copy CSS
              </button>
              <button
                type="button"
                className="rounded-lg border border-[var(--line)] py-1.5 text-[10px]"
                onClick={() => void navigator.clipboard.writeText(tw)}
              >
                Copy Tailwind
              </button>
            </div>
          </>
        ) : (
          <p className="text-[11px] text-[var(--muted)]">
            Hover a layer to measure spacing against the board and neighbors.
          </p>
        )}
        <button
          type="button"
          className="mt-2 w-full rounded-lg border border-[var(--line)] py-1.5 text-[10px]"
          onClick={() => void navigator.clipboard.writeText(tokenCss)}
        >
          Copy token CSS
        </button>
      </div>
    </>
  )
}
