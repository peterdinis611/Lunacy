import { describe, expect, it } from "vitest"
import { auditShapes, contrastRatio } from "@/lib/a11y-audit"
import type { Shape } from "@/lib/types"

describe("a11y-audit", () => {
  it("flags low contrast text", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5)
    const issues = auditShapes([
      {
        id: "t1",
        type: "text",
        name: "Label",
        x: 0,
        y: 0,
        w: 100,
        h: 20,
        fill: "#aaaaaa",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 1,
        fontSize: 14,
        text: "Hi",
      } as Shape,
    ])
    expect(issues.some((i) => i.kind === "contrast")).toBe(true)
  })
})
