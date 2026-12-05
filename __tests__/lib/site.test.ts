import { describe, expect, it } from "vitest"
import {
  BRAND_ACCENT,
  BRAND_NAME,
  BRAND_PREFIX,
  SITE_NAME,
  resolvePublicOrigin,
} from "@/lib/site"

describe("site brand constants", () => {
  it("keeps the Lunacy brand split", () => {
    expect(BRAND_NAME).toBe("lunacy")
    expect(SITE_NAME).toBe("Lunacy")
    expect(BRAND_PREFIX + BRAND_ACCENT).toBe("lunacy")
  })
})

describe("resolvePublicOrigin", () => {
  it("returns undefined for empty input", () => {
    expect(resolvePublicOrigin(undefined)).toBeUndefined()
    expect(resolvePublicOrigin("")).toBeUndefined()
  })

  it("accepts http(s) origins and strips paths", () => {
    expect(resolvePublicOrigin("https://lunacy.app/workspace")).toBe(
      "https://lunacy.app",
    )
    expect(resolvePublicOrigin("http://localhost:3000")).toBe(
      "http://localhost:3000",
    )
  })

  it("rejects non-http protocols and invalid URLs", () => {
    expect(resolvePublicOrigin("ftp://files.example")).toBeUndefined()
    expect(resolvePublicOrigin("not a url")).toBeUndefined()
  })
})
