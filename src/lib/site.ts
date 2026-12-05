export const BRAND_NAME = "lunacy"
export const SITE_NAME = "Lunacy"
export const BRAND_PREFIX = "luna"
export const BRAND_ACCENT = "cy"

export function resolvePublicOrigin(value: string | undefined) {
  if (!value) return undefined

  try {
    const url = new URL(value)
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin
  } catch {
    return undefined
  }
}

export const siteOrigin = resolvePublicOrigin(process.env.SITE_URL)
