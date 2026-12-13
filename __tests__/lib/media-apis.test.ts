import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"
import {
  fitMediaSize,
  fetchGradients,
  fetchQuotes,
  fetchArt,
  fetchShadows,
  fetchDevices,
  fetchMix,
  fetchTypeScale,
} from "@/lib/media-apis"

describe("fitMediaSize", () => {
  it("keeps size under maxDim and preserves aspect ratio", () => {
    expect(fitMediaSize(1200, 800, 360)).toEqual({ w: 360, h: 240 })
  })

  it("does not upscale smaller images", () => {
    expect(fitMediaSize(120, 80, 360)).toEqual({ w: 120, h: 80 })
  })

  it("falls back when dimensions are missing", () => {
    expect(fitMediaSize(0, 0, 360)).toEqual({ w: 360, h: 360 })
  })

  it("enforces a 48px minimum on the short side", () => {
    expect(fitMediaSize(10, 200, 360)).toEqual({ w: 48, h: 200 })
  })
})

describe("media fetch helpers", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          gradients: [],
          quotes: [],
          items: [],
          source: "test",
          total: 0,
        }),
      ),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("builds /api/gradients query", async () => {
    await fetchGradients({ q: "pink", limit: 12 })
    expect(fetch).toHaveBeenCalledWith("/api/gradients?q=pink&limit=12")
  })

  it("builds /api/quotes query", async () => {
    await fetchQuotes({ q: "design", limit: 8, page: 2 })
    expect(fetch).toHaveBeenCalledWith("/api/quotes?q=design&limit=8&page=2")
  })

  it("builds /api/art query with cma source", async () => {
    await fetchArt({ q: "landscape", source: "cma", limit: 18 })
    expect(fetch).toHaveBeenCalledWith(
      "/api/art?q=landscape&source=cma&limit=18",
    )
  })

  it("builds /api/shadows query", async () => {
    await fetchShadows({ color: "#ff3270", id: "md" })
    expect(fetch).toHaveBeenCalledWith("/api/shadows?color=ff3270&id=md")
  })

  it("builds /api/devices query", async () => {
    await fetchDevices({ category: "phone", q: "iphone" })
    expect(fetch).toHaveBeenCalledWith(
      "/api/devices?category=phone&q=iphone",
    )
  })

  it("builds /api/mix query", async () => {
    await fetchMix({ a: "#000", b: "#fff", t: 0.5, mode: "linear" })
    expect(fetch).toHaveBeenCalledWith(
      "/api/mix?a=000&b=fff&t=0.5&mode=linear",
    )
  })

  it("builds /api/type-scale query", async () => {
    await fetchTypeScale({ base: 16, ratio: "golden", steps: 8 })
    expect(fetch).toHaveBeenCalledWith(
      "/api/type-scale?base=16&ratio=golden&steps=8",
    )
  })
})
