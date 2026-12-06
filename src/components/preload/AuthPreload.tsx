"use client"

import { PreloadMark } from "./PreloadMark"

type Props = {
  label?: string
}

export function AuthPreload({ label = "Pripravujem prihlásenie…" }: Props) {
  return (
    <div
      className="preload-auth"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="preload-atmosphere" aria-hidden />
      <div className="preload-auth-card">
        <PreloadMark />
        <span className="preload-bar is-xl" style={{ animationDelay: "80ms" }} />
        <span className="preload-bar is-lg" style={{ animationDelay: "130ms" }} />
        <span className="preload-field" style={{ animationDelay: "180ms" }} />
        <span className="preload-field" style={{ animationDelay: "230ms" }} />
        <span className="preload-chip is-accent is-wide" style={{ animationDelay: "280ms" }} />
        <p className="preload-label">
          <span className="preload-label-dot" />
          {label}
        </p>
      </div>
    </div>
  )
}
