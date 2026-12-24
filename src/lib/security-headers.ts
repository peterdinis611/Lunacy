import { imageSrcCsp } from "./image-hosts"

function convexConnectSrc() {
  const raw = process.env.NEXT_PUBLIC_CONVEX_URL
  const extras = [
    "https://*.convex.cloud",
    "wss://*.convex.cloud",
    "https://*.convex.site",
    "http://127.0.0.1:3210",
    "ws://127.0.0.1:3210",
    "http://localhost:3210",
    "ws://localhost:3210",
  ]
  if (!raw) return extras
  try {
    const url = new URL(raw)
    extras.push(url.origin)
    extras.push(url.origin.replace(/^http/, "ws"))
  } catch {
    /* ignore invalid deployment URL */
  }
  return extras
}

export function contentSecurityPolicy(opts?: { embed?: boolean }) {
  const isDev = process.env.NODE_ENV !== "production"
  const frameAncestors = opts?.embed ? "*" : "'none'"
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `img-src ${imageSrcCsp()}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self' ${convexConnectSrc().join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
    opts?.embed ? "frame-src 'self'" : "frame-src 'self'",
  ].join("; ")
}

export function baseSecurityHeaders(opts?: {
  embed?: boolean
  share?: boolean
}): { key: string; value: string }[] {
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    {
      key: "Referrer-Policy",
      value: opts?.share ? "no-referrer" : "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
    {
      key: "Content-Security-Policy",
      value: contentSecurityPolicy({ embed: opts?.embed }),
    },
  ]
  headers.push({
    key: "X-Frame-Options",
    // Last matching header wins; embed must override the app-wide DENY.
    value: opts?.embed ? "ALLOWALL" : "DENY",
  })
  if (process.env.NODE_ENV === "production") {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    })
  }
  return headers
}
