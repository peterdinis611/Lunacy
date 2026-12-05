"use client"

import { X } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function PresentOverlay() {
  const presentMode = useDesignStore((s) => s.presentMode)
  const setPresentMode = useDesignStore((s) => s.setPresentMode)
  const file = useDesignStore((s) => s.activeFile())
  const navigatePrototype = useDesignStore((s) => s.navigatePrototype)
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const links = file?.prototypeLinks ?? []

  if (!presentMode) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-40">
      <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)]/95 px-3 py-2 shadow-lg backdrop-blur">
        <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Present
        </span>
        <button
          type="button"
          onClick={() => setPresentMode(false)}
          className="grid size-7 place-items-center rounded-lg hover:bg-[var(--panel-2)]"
        >
          <X className="size-4" />
        </button>
      </div>

      {links.map((link) => {
        const from = file?.shapes.find((s) => s.id === link.fromShapeId)
        if (!from) return null
        return (
          <button
            key={link.id}
            type="button"
            title={link.label || "Go"}
            onClick={() => navigatePrototype(link.toShapeId)}
            className="pointer-events-auto absolute rounded-md border-2 border-[var(--accent)]/70 bg-[var(--accent)]/10"
            style={{
              left: from.x * zoom + panX,
              top: from.y * zoom + panY,
              width: from.w * zoom,
              height: from.h * zoom,
            }}
          />
        )
      })}
    </div>
  )
}
