import { describe, expect, it } from "vitest"
import {
  assertFilePayload,
  assertShapes,
  clip,
  MAX_COMMENT,
  MAX_GUEST_NAME,
} from "@convex/limits"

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

  it("rejects oversized documents, names, and lists", () => {
    expect(() =>
      assertShapes([{ blob: "x".repeat(800_001) }]),
    ).toThrow(/Document too large/)
    expect(() => assertFilePayload({ name: "n".repeat(81) })).toThrow(
      /Name too long/,
    )
    expect(() =>
      assertFilePayload({ tokens: Array.from({ length: 201 }, () => ({})) }),
    ).toThrow(/Too many tokens/)
    expect(() => assertFilePayload({ pages: "nope" })).toThrow(/Invalid pages/)
    expect(() =>
      assertFilePayload({ ops: Array.from({ length: 2001 }, () => ({})) }),
    ).toThrow(/Too many ops/)
    expect(() => assertFilePayload({ ops: {} })).toThrow(/Invalid ops/)
  })

  it("clips comments and guest names", () => {
    expect(clip("  hello world  ", 5)).toBe("hello")
    expect(clip("   ", MAX_COMMENT)).toBe("")
    expect(clip("G".repeat(80), MAX_GUEST_NAME)).toHaveLength(MAX_GUEST_NAME)
  })
})
