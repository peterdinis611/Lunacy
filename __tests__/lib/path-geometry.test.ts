import { describe, expect, it } from "vitest"
import { booleanCompoundPath, pointsToPath, rectPath } from "@/lib/path-geometry"
import type { Shape } from "@/lib/types"

describe("path-geometry", () => {
  it("builds rect and point paths", () => {
    expect(rectPath(100, 50, 0)).toContain("H100")
    expect(pointsToPath([{ x: 0, y: 0 }, { x: 10, y: 10 }], true)).toBe(
      "M0 0L10 10Z",
    )
  })

  it("compounds boolean paths", () => {
    const a = {
      id: "a",
      type: "rect",
      name: "a",
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      fill: "#f00",
      stroke: "transparent",
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
    } as Shape
    const b = { ...a, id: "b", x: 40, y: 40 }
    const out = booleanCompoundPath([a, b], "subtract")
    expect(out.pathData.length).toBeGreaterThan(10)
    expect(out.w).toBeGreaterThan(0)
  })
})
