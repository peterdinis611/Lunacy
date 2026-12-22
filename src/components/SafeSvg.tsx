"use client"

import { useEffect, useState } from "react"
import { sanitizeSvgMarkup } from "@/lib/svg-sanitize"

export function SafeSvg({
  svg,
  alt = "",
  className,
}: {
  svg: string
  alt?: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const clean = sanitizeSvgMarkup(svg)
    const blob = new Blob([clean], { type: "image/svg+xml;charset=utf-8" })
    const next = URL.createObjectURL(blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [svg])

  if (!url) return null

  return (
    // SVG previews are untrusted markup; img blocks script execution.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={className} draggable={false} />
  )
}
