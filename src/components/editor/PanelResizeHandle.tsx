"use client"

import type { PointerEvent as ReactPointerEvent } from "react"

type Props = {
  edge: "left" | "right"
  dragging?: boolean
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void
  onDoubleClick?: () => void
  label?: string
}

export function PanelResizeHandle({
  edge,
  dragging,
  onPointerDown,
  onDoubleClick,
  label = "Resize panel width",
}: Props) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      title={`${label} · double-click to reset`}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      className={[
        "editor-panel-resize",
        edge === "left" ? "is-left" : "is-right",
        dragging ? "is-dragging" : "",
      ].join(" ")}
    >
      <span className="editor-panel-resize-grip" aria-hidden />
    </div>
  )
}
