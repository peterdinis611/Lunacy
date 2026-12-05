import { describe, expect, it, vi, afterEach } from "vitest"
import {
  designFileName,
  displayUserName,
  formatFileCount,
  relativeUpdated,
} from "@/i18n/format"
import { isLocale, DEFAULT_LOCALE, LOCALES } from "@/i18n/config"
import en from "@/i18n/dictionaries/en"
import sk from "@/i18n/dictionaries/sk"

describe("isLocale", () => {
  it("accepts supported locales", () => {
    for (const locale of LOCALES) {
      expect(isLocale(locale)).toBe(true)
    }
    expect(DEFAULT_LOCALE).toBe("sk")
  })

  it("rejects unknown values", () => {
    expect(isLocale("de")).toBe(false)
    expect(isLocale("")).toBe(false)
    expect(isLocale(null)).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })
})

describe("displayUserName", () => {
  it("prefers a real display name", () => {
    expect(displayUserName("Peter", "pdinis1@gmail.com")).toBe("Peter")
  })

  it("falls back from seed placeholders to username", () => {
    expect(displayUserName("Draft user", "pdinis1@gmail.com")).toBe(
      "pdinis1@gmail.com",
    )
    expect(displayUserName("Lunacy User", "alex@studio.com")).toBe(
      "alex@studio.com",
    )
  })

  it("falls back to User when nothing usable exists", () => {
    expect(displayUserName("", "")).toBe("User")
    expect(displayUserName(null, null)).toBe("User")
  })
})

describe("formatFileCount", () => {
  it("uses English singular/plural", () => {
    expect(formatFileCount(1, "en", en)).toBe("1 file")
    expect(formatFileCount(5, "en", en)).toBe("5 files")
  })

  it("uses Slovak few/many forms", () => {
    expect(formatFileCount(1, "sk", sk)).toBe("1 súbor")
    expect(formatFileCount(3, "sk", sk)).toBe("3 súbory")
    expect(formatFileCount(5, "sk", sk)).toBe("5 súborov")
  })
})

describe("designFileName", () => {
  it("fills the design index", () => {
    expect(designFileName(2, en)).toBe("Design 2")
  })
})

describe("relativeUpdated", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("returns relative buckets", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-05T12:00:00Z"))

    expect(relativeUpdated(Date.now() - 20_000, "en", en)).toBe("just now")
    expect(relativeUpdated(Date.now() - 5 * 60_000, "en", en)).toBe(
      "5 min ago",
    )
    expect(relativeUpdated(Date.now() - 3 * 60 * 60_000, "en", en)).toBe(
      "3 h ago",
    )
    expect(relativeUpdated(Date.now() - 2 * 24 * 60 * 60_000, "en", en)).toBe(
      "2 d ago",
    )
  })
})
