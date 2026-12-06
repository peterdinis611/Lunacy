"use client"

import { PreloadMark } from "./PreloadMark"

type Props = {
  label?: string
}

export function WorkspacePreload({ label = "Načítavam workspace…" }: Props) {
  return (
    <div
      className="preload-workspace"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="preload-atmosphere" aria-hidden />
      <header className="preload-workspace-top">
        <PreloadMark size="sm" />
        <div className="preload-bars is-end">
          <span className="preload-bar is-md" style={{ animationDelay: "80ms" }} />
          <span className="preload-chip is-accent" style={{ animationDelay: "140ms" }} />
        </div>
      </header>

      <div className="preload-workspace-main">
        <div className="preload-workspace-head">
          <span className="preload-bar is-xl" style={{ animationDelay: "60ms" }} />
          <p className="preload-label">
            <span className="preload-label-dot" />
            {label}
          </p>
        </div>

        <div className="preload-file-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <article
              key={i}
              className="preload-file-card"
              style={{ animationDelay: `${100 + i * 70}ms` }}
            >
              <div className="preload-file-thumb">
                <span className="preload-scan is-soft" />
                <span className="preload-shape is-a" />
                <span className="preload-shape is-c" />
              </div>
              <span className="preload-bar is-md" />
              <span className="preload-bar is-sm" />
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
