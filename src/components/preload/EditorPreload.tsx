"use client"

import { PreloadMark } from "./PreloadMark"

type Props = {
  label?: string
}

export function EditorPreload({ label = "Pripravujem editor…" }: Props) {
  return (
    <div
      className="preload-editor"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <header className="preload-editor-top">
        <div className="preload-editor-brand">
          <PreloadMark size="sm" />
        </div>
        <div className="preload-bars">
          <span className="preload-bar is-sm" style={{ animationDelay: "40ms" }} />
          <span className="preload-bar is-md" style={{ animationDelay: "90ms" }} />
          <span className="preload-bar is-lg" style={{ animationDelay: "140ms" }} />
        </div>
        <div className="preload-bars is-end">
          <span className="preload-chip" style={{ animationDelay: "180ms" }} />
          <span className="preload-chip is-accent" style={{ animationDelay: "220ms" }} />
        </div>
      </header>

      <div className="preload-editor-body">
        <aside className="preload-editor-rail">
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className="preload-rail-btn"
              style={{ animationDelay: `${80 + i * 45}ms` }}
            />
          ))}
        </aside>

        <aside className="preload-editor-drawer">
          <span className="preload-bar is-md" style={{ animationDelay: "120ms" }} />
          <div className="preload-drawer-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={i}
                className="preload-card"
                style={{ animationDelay: `${160 + i * 55}ms` }}
              />
            ))}
          </div>
        </aside>

        <main className="preload-editor-canvas">
          <div className="preload-board is-editor">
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
          <p className="preload-label is-canvas">
            <span className="preload-label-dot" />
            {label}
          </p>
        </main>

        <aside className="preload-editor-dock">
          <span className="preload-bar is-full" style={{ animationDelay: "100ms" }} />
          <span className="preload-bar is-lg" style={{ animationDelay: "160ms" }} />
          <span className="preload-bar is-md" style={{ animationDelay: "210ms" }} />
          <span className="preload-bar is-sm" style={{ animationDelay: "260ms" }} />
          <span className="preload-swatch-row" style={{ animationDelay: "300ms" }}>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="preload-bar is-full" style={{ animationDelay: "340ms" }} />
          <span className="preload-bar is-lg" style={{ animationDelay: "390ms" }} />
        </aside>
      </div>

      <footer className="preload-editor-bottom">
        <div className="preload-bars">
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className="preload-tool"
              style={{ animationDelay: `${120 + i * 40}ms` }}
            />
          ))}
        </div>
        <span className="preload-chip" style={{ animationDelay: "360ms" }} />
      </footer>
    </div>
  )
}
