"use client"

import { BrandMark, BrandWordmark } from "@/components/brand/BrandMark"

export function PreloadMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  return (
    <div className={["preload-mark", `is-${size}`].join(" ")} aria-hidden>
      <BrandMark size={size} />
      <BrandWordmark className="preload-mark-name" />
    </div>
  )
}
