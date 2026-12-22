import { describe, expect, it } from "vitest"
import {
  resolveShapePaint,
  tokensFromPalette,
  tokensToCss,
  upsertToken,
} from "@/lib/tokens"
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

  it("resolves dark token values and emits CSS variables", () => {
    const tokens = [
      {
        id: "t1",
        name: "brand/accent",
        kind: "color" as const,
        value: "#112233",
        valueDark: "#abcdef",
      },
    ]
    const shape = {
      fill: "#000000",
      stroke: "transparent",
      radius: 0,
      fillToken: "t1",
    } as Shape
    expect(resolveShapePaint(shape, tokens, "dark").fill).toBe("#abcdef")
    expect(tokensToCss(tokens, "light")).toContain("--brand-accent: #112233;")
  })
})
