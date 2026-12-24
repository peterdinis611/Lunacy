import { describe, expect, it, beforeEach, afterEach, vi } from "vitest"
import { fontDisplayName, fontFamilyCss, loadGoogleFont } from "@/lib/google-fonts"

describe("fontFamilyCss", () => {
  it("quotes the family name", () => {
    expect(fontFamilyCss("Playfair Display")).toBe(
      `"Playfair Display", sans-serif`,
    )
  })
})

describe("fontDisplayName", () => {
  it("turns theme tokens and stacks into readable names", () => {
    expect(fontDisplayName("var(--font-outfit), sans-serif")).toBe("Outfit")
    expect(fontDisplayName("var(--font-plex), monospace")).toBe("IBM Plex Mono")
    expect(fontDisplayName(`"Playfair Display", sans-serif`)).toBe(
      "Playfair Display",
    )
    expect(fontDisplayName(undefined)).toBe("Outfit")
    expect(fontDisplayName("   ")).toBe("Outfit")
    expect(fontDisplayName("Georgia, 'Times New Roman', serif")).toBe("Georgia")
    expect(fontDisplayName("'Helvetica Neue', sans-serif")).toBe("Helvetica Neue")
  })
})

describe("loadGoogleFont", () => {
  beforeEach(() => {
    document.head.innerHTML = ""
    const createElement = document.createElement.bind(document)
    vi.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
      options?: ElementCreationOptions,
    ) => {
      const el = createElement(tagName, options)
      if (tagName.toLowerCase() === "link") {
        const link = el as HTMLLinkElement
        let href = ""
        Object.defineProperty(link, "href", {
          configurable: true,
          get: () => href,
          set: (value: string) => {
            href = value
          },
        })
      }
      return el
    }) as typeof document.createElement)
  })

  afterEach(() => {
    document.head.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("injects a stylesheet once per family", () => {
    const family = `Test Font ${Math.random().toString(36).slice(2, 8)}`
    loadGoogleFont(family, [400, 700])
    loadGoogleFont(family, [400, 700])

    const links = [
      ...document.head.querySelectorAll("link[rel='stylesheet']"),
    ] as HTMLLinkElement[]
    expect(links).toHaveLength(1)
    expect(links[0]!.href).toContain("fonts.googleapis.com/css2")
    expect(links[0]!.href).toContain("wght@400;700")
  })

  it("loads a second family as another link", () => {
    const a = `Alpha ${Math.random().toString(36).slice(2, 8)}`
    const b = `Beta ${Math.random().toString(36).slice(2, 8)}`
    loadGoogleFont(a)
    loadGoogleFont(b)
    expect(document.head.querySelectorAll("link[rel='stylesheet']")).toHaveLength(
      2,
    )
  })
})
