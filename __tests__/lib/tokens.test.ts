import { describe, expect, it } from "vitest"
import { resolveShapePaint, tokensFromPalette, upsertToken } from "@/lib/tokens"
import type { Shape } from "@/lib/types"

describe("tokens", () => {
  it("resolves fill from token id", () => {
    const tokens = tokensFromPalette("brand", ["#112233", "#445566"])
    const shape = {
      fill: "#000000",
      stroke: "transparent",
      radius: 0,
      fillToken: tokens[0]!.id,
    } as Shape
    expect(resolveShapePaint(shape, tokens).fill).toBe("#112233")
  })

  it("upserts and updates tokens", () => {
    let tokens = upsertToken([], {
      name: "gap",
      kind: "spacing",
      value: "12",
    })
    expect(tokens).toHaveLength(1)
    tokens = upsertToken(tokens, {
      id: tokens[0]!.id,
      name: "gap",
      kind: "spacing",
      value: "16",
    })
    expect(tokens[0]!.value).toBe("16")
  })
})
