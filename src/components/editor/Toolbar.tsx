"use client"

import {
  Circle,
  Frame,
  Hand,
  MousePointer2,
  PenTool,
  Ruler,
  Square,
  Type,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import type { Tool } from "@/lib/types"

const TOOLS: { id: Tool; icon: typeof Square; label: string; key: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select", key: "V" },
  { id: "hand", icon: Hand, label: "Hand", key: "H" },
  { id: "frame", icon: Frame, label: "Board", key: "F" },
  { id: "rect", icon: Square, label: "Rectangle", key: "R" },
  { id: "ellipse", icon: Circle, label: "Ellipse", key: "O" },
  { id: "text", icon: Type, label: "Text", key: "T" },
  { id: "pen", icon: PenTool, label: "Pen", key: "P" },
  { id: "inspect", icon: Ruler, label: "Inspect", key: "I" },
]

export function Toolbar() {
  const tool = useDesignStore((s) => s.tool)
  const setTool = useDesignStore((s) => s.setTool)
  const zoom = useDesignStore((s) => s.zoom)
  const setZoom = useDesignStore((s) => s.setZoom)
  const addShape = useDesignStore((s) => s.addShape)

  function onTool(id: Tool) {
    if (id === "frame" || id === "rect" || id === "ellipse" || id === "text") {
      addShape({ type: id })
      return
    }
    setTool(id)
  }

  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/95 p-1.5 shadow-2xl backdrop-blur">
      {TOOLS.map(({ id, icon: Icon, label, key }) => {
        const active = tool === id
        return (
          <button
            key={id}
            type="button"
            title={`${label} (${key})`}
            onClick={() => onTool(id)}
            className={[
              "inline-flex size-9 items-center justify-center rounded-xl transition",
              active
                ? "bg-[var(--accent)] text-white"
                : "text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]",
            ].join(" ")}
          >
            <Icon className="size-4" strokeWidth={2.2} />
          </button>
        )
      })}
      <span className="mx-1 h-6 w-px bg-[var(--line)]" />
      <button
        type="button"
        title="Zoom out"
        onClick={() => setZoom(zoom / 1.15)}
        className="inline-flex size-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
      >
        <ZoomOut className="size-4" />
      </button>
      <span className="min-w-[3.2rem] text-center font-mono text-[11px] text-[var(--muted)]">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        title="Zoom in"
        onClick={() => setZoom(zoom * 1.15)}
        className="inline-flex size-9 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
      >
        <ZoomIn className="size-4" />
      </button>
    </div>
  )
}
