import { isAllowedImageHost } from "./image-hosts"

const DATA_IMAGE =
  /^data:image\/(?:png|jpe?g|gif|webp)(?:;charset=[^;,]+)?(?:;base64)?,/i

function isLocalHttp(url: URL) {
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1")
  )
}

/** Allow raster data URLs, blobs, same-origin paths, Convex storage, and known image hosts. */
export function safeImageHref(raw: string | undefined | null): string | null {
  if (!raw) return null
  const value = raw.trim()
  if (!value) return null
  if (DATA_IMAGE.test(value)) return value
  if (value.startsWith("blob:")) return value
  if (value.startsWith("/") && !value.startsWith("//")) return value
  try {
    const url = new URL(value)
    if (url.protocol === "https:" && isAllowedImageHost(url.hostname)) return value
    if (isLocalHttp(url)) return value
  } catch {
    return null
  }
  return null
}

/** Fragment refs stay in-document; everything else must be a safe image URL. */
export function safeSvgHref(raw: string | undefined | null): string | null {
  if (!raw) return null
  const value = raw.trim()
  if (value.startsWith("#") && !/[<>"'\s]/.test(value)) return value
  return safeImageHref(value)
}

/** Keep path data from breaking out of an SVG attribute. */
export function safePathData(raw: string | undefined | null): string {
  if (!raw) return ""
  return raw.replace(/[<>]/g, "").slice(0, 20_000)
}
