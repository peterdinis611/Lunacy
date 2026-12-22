"use client"

import { useEffect, useRef } from "react"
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
  const delayTimers = useRef<number[]>([])

  useEffect(() => {
    if (!presentMode) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPresentMode(false)
        return
      }
      const frames = (file?.shapes ?? []).filter((s) => s.type === "frame")
      if (frames.length === 0) return
      const currentId = file?.activeBoardId ?? frames[0]?.id
      const index = Math.max(
        0,
        frames.findIndex((f) => f.id === currentId),
      )
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        const next = frames[(index + 1) % frames.length]
        if (next) navigatePrototype(next.id)
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const prev = frames[(index - 1 + frames.length) % frames.length]
        if (prev) navigatePrototype(prev.id)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [presentMode, file, navigatePrototype, setPresentMode])

  useEffect(() => {
    if (!presentMode) return
    delayTimers.current.forEach((id) => window.clearTimeout(id))
    delayTimers.current = []
    for (const link of links) {
      if (link.trigger !== "delay") continue
      const timer = window.setTimeout(() => {
        navigatePrototype(link.toShapeId)
      }, link.delayMs ?? 800)
      delayTimers.current.push(timer)
    }
    return () => {
      delayTimers.current.forEach((id) => window.clearTimeout(id))
      delayTimers.current = []
    }
  }, [presentMode, links, navigatePrototype, file?.activeBoardId])

  if (!presentMode) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-40">
      <div className="pointer-events-auto absolute top-3 right-3 flex items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)]/95 px-3 py-2 shadow-lg backdrop-blur">
        <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Present · ← → boards · Esc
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
            title={link.label || link.trigger}
            onClick={() => {
              if (link.trigger === "click") navigatePrototype(link.toShapeId)
            }}
            onMouseEnter={() => {
              if (link.trigger === "hover") navigatePrototype(link.toShapeId)
            }}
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
