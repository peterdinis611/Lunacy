"use client"

import {
  Grid3x3,
  Hand,
  Magnet,
  Maximize2,
  MousePointer2,
  Pipette,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function BottomBar({ onFitBoard }: { onFitBoard: () => void }) {
  const tool = useDesignStore((s) => s.tool)
  const setTool = useDesignStore((s) => s.setTool)
  const zoom = useDesignStore((s) => s.zoom)
  const setZoom = useDesignStore((s) => s.setZoom)
  const snapToGuides = useDesignStore((s) => s.snapToGuides)
  const toggleSnap = useDesignStore((s) => s.toggleSnap)
  const showGrid = useDesignStore((s) => s.showGrid)
  const toggleGrid = useDesignStore((s) => s.toggleGrid)
  const file = useDesignStore((s) => s.activeFile())

  return (
    <footer className="editor-chrome-in flex h-10 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[var(--line)] bg-[var(--panel)]/95 px-3 backdrop-blur-md select-none">
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="inline-flex shrink-0 items-center rounded-lg border border-[var(--line)] bg-[var(--ink)] p-0.5">
          {(
            [
              ["select", MousePointer2, "Výber (V)"],
              ["hand", Hand, "Posun plátna (H)"],
              ["eyedropper", Pipette, "Eyedropper (I)"],
            ] as const
          ).map(([id, Icon, title]) => (
            <button
              key={id}
              type="button"
              title={title}
              onClick={() => setTool(id)}
              className={[
                "inline-flex size-7 items-center justify-center rounded-md transition duration-200",
                tool === id
                  ? "bg-[var(--accent)] text-white shadow-[0_0_16px_-4px_var(--accent)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)] hover:scale-105",
              ].join(" ")}
            >
              <Icon className="size-3.5" />
            </button>
          ))}
        </div>

        <button
          type="button"
          title="Inteligentné vodítka"
          onClick={toggleSnap}
          className={[
            "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-[11px] transition",
            snapToGuides
              ? "border-[var(--accent-2)]/40 bg-[var(--accent-2)]/10 text-[var(--accent-2)]"
              : "border-[var(--line)] bg-[var(--ink)] text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          <Magnet className="size-3" />
          <span className="hidden md:inline">Vodítka</span>
        </button>

        <button
          type="button"
          title="Mriežka plátna"
          onClick={toggleGrid}
          className={[
            "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-[11px] transition",
            showGrid
              ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
              : "border-[var(--line)] bg-[var(--ink)] text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          <Grid3x3 className="size-3" />
          <span className="hidden md:inline">Mriežka</span>
        </button>

        {file && (
          <span className="ml-1 hidden whitespace-nowrap font-mono text-[10px] text-[var(--muted)] lg:inline">
            {file.shapes.length} {file.shapes.length === 1 ? "vrstva" : "vrstiev"}
          </span>
        )}
      </div>

      {/* Canva-style zoom slider + fit */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          title="Oddialiť"
          onClick={() => setZoom(zoom - 0.15)}
          className="inline-flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ZoomOut className="size-3.5" />
        </button>
        <input
          type="range"
          aria-label="Priblíženie"
          min={0.25}
          max={2.25}
          step={0.05}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="hidden w-24 accent-[var(--accent)] lg:block"
        />
        <button
          type="button"
          title="Resetovať na 100%"
          onClick={() => setZoom(1)}
          className="min-w-[2.8rem] whitespace-nowrap rounded-md px-1.5 py-0.5 text-center font-mono text-[11px] tabular-nums text-[var(--fg)] hover:bg-[var(--panel-2)]"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          title="Priblížiť"
          onClick={() => setZoom(zoom + 0.15)}
          className="inline-flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ZoomIn className="size-3.5" />
        </button>
        <span className="h-4 w-px bg-[var(--line)]" />
        <button
          type="button"
          title="Prispôsobiť obrazovke"
          onClick={onFitBoard}
          className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] text-[var(--muted)] transition hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <Maximize2 className="size-3" />
          <span className="hidden md:inline">Prispôsobiť</span>
        </button>
      </div>
    </footer>
  )
}
