"use client"

import {
  Circle,
  Frame,
  Grid3x3,
  Hand,
  Magnet,
  Maximize2,
  MousePointer2,
  GitBranch,
  PenTool,
  Pipette,
  Ruler,
  Square,
  Type,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import type { Tool } from "@/lib/types"

export function BottomBar({ onFitBoard }: { onFitBoard: () => void }) {
  const tool = useDesignStore((s) => s.tool)
  const setTool = useDesignStore((s) => s.setTool)
  const zoom = useDesignStore((s) => s.zoom)
  const setZoom = useDesignStore((s) => s.setZoom)
  const snapToGuides = useDesignStore((s) => s.snapToGuides)
  const toggleSnap = useDesignStore((s) => s.toggleSnap)
  const showGrid = useDesignStore((s) => s.showGrid)
  const toggleGrid = useDesignStore((s) => s.toggleGrid)
  const addShape = useDesignStore((s) => s.addShape)
  const file = useDesignStore((s) => s.activeFile())

  function pickTool(id: Tool) {
    if (id === "frame" || id === "rect" || id === "ellipse" || id === "text") {
      addShape({ type: id })
      setTool("select")
      return
    }
    setTool(id)
  }

  const tools: { id: Tool; icon: typeof Square; title: string }[] = [
    { id: "select", icon: MousePointer2, title: "Select (V)" },
    { id: "hand", icon: Hand, title: "Pan (H)" },
    { id: "frame", icon: Frame, title: "Board (F)" },
    { id: "rect", icon: Square, title: "Rectangle (R)" },
    { id: "ellipse", icon: Circle, title: "Ellipse (O)" },
    { id: "text", icon: Type, title: "Text (T)" },
    { id: "pen", icon: PenTool, title: "Pen (P)" },
    { id: "prototype", icon: GitBranch, title: "Prototype · click source then target" },
    { id: "eyedropper", icon: Pipette, title: "Eyedropper" },
    { id: "inspect", icon: Ruler, title: "Inspect (I)" },
  ]

  return (
    <footer className="editor-chrome-in flex h-9 shrink-0 items-center justify-between gap-2 overflow-hidden border-t border-[var(--line)] bg-[var(--panel)]/95 px-2 backdrop-blur-md select-none">
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="inline-flex shrink-0 items-center rounded-lg border border-[var(--line)] bg-[var(--ink)] p-0.5">
          {tools.map(({ id, icon: Icon, title }) => (
            <button
              key={id}
              type="button"
              title={title}
              onClick={() => pickTool(id)}
              className={[
                "inline-flex size-7 items-center justify-center rounded-md transition",
                tool === id
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--fg)]",
              ].join(" ")}
            >
              <Icon className="size-3.5" />
            </button>
          ))}
        </div>

        <button
          type="button"
          title="Guides"
          onClick={toggleSnap}
          className={[
            "inline-flex size-7 items-center justify-center rounded-md border transition",
            snapToGuides
              ? "border-[var(--accent-2)]/40 bg-[var(--accent-2)]/10 text-[var(--accent-2)]"
              : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          <Magnet className="size-3.5" />
        </button>

        <button
          type="button"
          title="Grid"
          onClick={toggleGrid}
          className={[
            "inline-flex size-7 items-center justify-center rounded-md border transition",
            showGrid
              ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]"
              : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]",
          ].join(" ")}
        >
          <Grid3x3 className="size-3.5" />
        </button>

        {file && (
          <span className="hidden font-mono text-[10px] text-[var(--muted)] sm:inline">
            {file.shapes.length} layers
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          title="Zoom out"
          onClick={() => setZoom(zoom - 0.15)}
          className="inline-flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ZoomOut className="size-3.5" />
        </button>
        <button
          type="button"
          title="100%"
          onClick={() => setZoom(1)}
          className="min-w-[2.6rem] rounded-md px-1 py-0.5 text-center font-mono text-[11px] tabular-nums text-[var(--fg)] hover:bg-[var(--panel-2)]"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          title="Zoom in"
          onClick={() => setZoom(zoom + 0.15)}
          className="inline-flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ZoomIn className="size-3.5" />
        </button>
        <button
          type="button"
          title="Fit"
          onClick={onFitBoard}
          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <Maximize2 className="size-3" />
          <span className="hidden md:inline">Fit</span>
        </button>
      </div>
    </footer>
  )
}
