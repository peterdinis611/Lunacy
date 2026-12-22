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
})
