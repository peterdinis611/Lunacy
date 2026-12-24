import { describe, expect, it } from "vitest"
import { baseSecurityHeaders, contentSecurityPolicy } from "@/lib/security-headers"

describe("security headers", () => {
  it("denies framing for the app and allows the embed", () => {
    expect(contentSecurityPolicy()).toContain("frame-ancestors 'none'")
    expect(contentSecurityPolicy({ embed: true })).toContain("frame-ancestors *")
  })

  it("sets no-referrer on share responses", () => {
    const share = baseSecurityHeaders({ share: true })
    expect(share.find((h) => h.key === "Referrer-Policy")?.value).toBe("no-referrer")
    const embed = baseSecurityHeaders({ share: true, embed: true })
    expect(embed.find((h) => h.key === "X-Frame-Options")?.value).toBe("ALLOWALL")
    expect(contentSecurityPolicy({ embed: true })).toContain(
      "https://fonts.googleapis.com",
    )
  })

  it("limits image sources to known hosts", () => {
    const csp = contentSecurityPolicy()
    expect(csp).toContain("img-src 'self' data: blob:")
    expect(csp).toContain("https://picsum.photos")
    expect(csp).toContain("https://api.iconify.design")
    expect(csp).not.toContain("img-src 'self' data: blob: https: http:")
    expect(csp).not.toMatch(/img-src[^;]*\shttp:(?!\/\/)/)
  })

  it("keeps nosniff, permissions, and HSTS on app responses", () => {
    const headers = Object.fromEntries(
      baseSecurityHeaders().map((header) => [header.key, header.value]),
    )
    expect(headers["X-Content-Type-Options"]).toBe("nosniff")
    expect(headers["Permissions-Policy"]).toContain("camera=()")
    expect(headers["X-Frame-Options"]).toBe("DENY")
    if (process.env.NODE_ENV === "production") {
      expect(headers["Strict-Transport-Security"]).toContain("max-age=")
    }
  })
})
