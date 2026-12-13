"use client"

import { BRAND_ACCENT, BRAND_PREFIX, SITE_NAME } from "@/lib/site"

type MarkSize = "sm" | "md" | "lg" | number

const SIZE_MAP = { sm: 20, md: 26, lg: 34 } as const

/** Solid crescent — outer disc minus offset disc (evenodd). */
const CRESCENT =
  "M14 2.5a13.5 13.5 0 1 0 .01 0ZM20.5 6.25a10.25 10.25 0 1 0 .01 0Z"

/**
 * Lunacy mark — one solid crescent. No plate, glow, orbit, or letter tile.
 */
export function BrandMark({
  size = "md",
  className,
  title,
}: {
  size?: MarkSize
  className?: string
  title?: string
}) {
  const px = typeof size === "number" ? size : SIZE_MAP[size]
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={["brand-mark", className].filter(Boolean).join(" ")}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d={CRESCENT}
        fill="var(--accent, #ff3270)"
      />
    </svg>
  )
}

export function BrandWordmark({
  className,
  showAccent = true,
}: {
  className?: string
  showAccent?: boolean
}) {
  return (
    <span className={["brand-wordmark", className].filter(Boolean).join(" ")}>
      {BRAND_PREFIX}
      {showAccent ? <em>{BRAND_ACCENT}</em> : null}
    </span>
  )
}

export function BrandLockup({
  size = "md",
  showWordmark = true,
  kicker,
  className,
}: {
  size?: MarkSize
  showWordmark?: boolean
  kicker?: string
  className?: string
}) {
  return (
    <span className={["brand-lockup", className].filter(Boolean).join(" ")}>
      <BrandMark size={size} title={SITE_NAME} />
      {showWordmark ? (
        <span className="brand-lockup-copy">
          {kicker ? <span className="brand-lockup-kicker">{kicker}</span> : null}
          <BrandWordmark />
        </span>
      ) : null}
    </span>
  )
}
