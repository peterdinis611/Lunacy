"use client"

import { PreloadMark } from "./PreloadMark"

type Props = {
  label?: string
  variant?: "full" | "shell"
}

export function PreloadScreen({
  label = "Načítavam…",
  variant = "full",
}: Props) {
  return (
    <div
      className={["preload-screen", variant === "shell" ? "is-shell" : ""].join(
        " ",
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="preload-atmosphere" aria-hidden />
      <div className="preload-stage">
        <div className="preload-board">
          <div className="preload-board-label">
            <span />
            <span />
          </div>
          <div className="preload-board-surface">
            <span className="preload-scan" />
            <span className="preload-shape is-a" />
            <span className="preload-shape is-b" />
            <span className="preload-shape is-c" />
            <span className="preload-grid" />
          </div>
        </div>
        <div className="preload-copy">
          <PreloadMark />
          <p className="preload-label">
            <span className="preload-label-dot" />
            {label}
          </p>
        </div>
      </div>
    </div>
  )
}
