import { describe, expect, it } from "vitest"
import { assertFilePayload, assertShapes } from "@convex/limits"

describe("document limits", () => {
  it("rejects non-arrays and oversized shape lists", () => {
    expect(() => assertShapes({})).toThrow(/Invalid shapes/)
    expect(() => assertShapes(Array.from({ length: 2501 }, () => ({})))).toThrow(
      /Too many shapes/,
    )
  })

  it("accepts a normal board payload", () => {
    expect(() =>
      assertFilePayload({
        shapes: [{ id: "a", type: "rect" }],
        tokens: [],
        pages: [],
        name: "Board",
      }),
    ).not.toThrow()
  })
})
