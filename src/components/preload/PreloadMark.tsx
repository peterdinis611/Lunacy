"use client"

import { BRAND_ACCENT, BRAND_PREFIX } from "@/lib/site"

export function PreloadMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <div className={["preload-mark", `is-${size}`].join(" ")} aria-hidden>
      <span className="preload-mark-tile">L</span>
      <span className="preload-mark-name">
        {BRAND_PREFIX}
        <em>{BRAND_ACCENT}</em>
      </span>
    </div>
  )
}
