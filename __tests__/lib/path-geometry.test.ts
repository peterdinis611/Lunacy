import { describe, expect, it } from "vitest"
import {
  booleanCompoundPath,
  localizePathData,
  pathBounds,
  pathWorldBounds,
  pointsToPath,
  rectPath,
} from "@/lib/path-geometry"
import type { Shape } from "@/lib/types"

describe("path-geometry", () => {
  it("builds rect and point paths", () => {
    expect(rectPath(100, 50, 0)).toContain("H100")
    expect(pointsToPath([{ x: 0, y: 0 }, { x: 10, y: 10 }], true)).toBe(
      "M0 0L10 10Z",
    )
    expect(
      pointsToPath(
        [
          { x: 0, y: 0, cx2: 4, cy2: 0, kind: "curve" },
          { x: 10, y: 10, cx: 8, cy: 12, kind: "curve" },
        ],
        false,
      ),
    ).toBe("M0 0C4 0 8 12 10 10")
  })

  it("measures path bounds from coordinates", () => {
    expect(pathBounds("M10 20 L40 50")).toEqual({ x: 10, y: 20, w: 30, h: 30 })
  })

  it("measures H/V commands and localizes absolute paths", () => {
    expect(pathWorldBounds("M10 10 H40 V30")).toEqual({
      x: 10,
      y: 10,
      w: 30,
      h: 20,
    })
    expect(localizePathData("M10 20 L40 50")).toEqual({
      pathData: "M0 0L30 30",
      x: 10,
      y: 20,
      w: 30,
      h: 30,
    })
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
