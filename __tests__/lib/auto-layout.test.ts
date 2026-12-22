import { describe, expect, it } from "vitest"
import { applyAutoLayoutToChildren, defaultLayout } from "@/lib/auto-layout"
import type { Shape } from "@/lib/types"

function frame(partial: Partial<Shape> & { id: string }): Shape {
  return {
    type: "frame",
    name: "Board",
    x: 0,
    y: 0,
    w: 400,
    h: 400,
    fill: "#fff",
    stroke: "#000",
    strokeWidth: 0,
    radius: 0,
    opacity: 1,
    layout: defaultLayout("vertical"),
    ...partial,
  } as Shape
}

function box(partial: Partial<Shape> & { id: string; y: number }): Shape {
  return {
    type: "rect",
    name: partial.id,
    x: 10,
    w: 80,
    h: 40,
    fill: "#f00",
    stroke: "transparent",
    strokeWidth: 0,
    radius: 0,
    opacity: 1,
    ...partial,
  } as Shape
}

describe("auto-layout", () => {
  it("stacks children vertically with gap", () => {
    const parent = frame({ id: "f" })
    const shapes = [
      parent,
      box({ id: "a", y: 100 }),
      box({ id: "b", y: 50 }),
    ]
    const next = applyAutoLayoutToChildren(parent, shapes)
    const a = next.find((s) => s.id === "a")!
    const b = next.find((s) => s.id === "b")!
    // ordered by y: b then a
    expect(b.y).toBe(16)
    expect(a.y).toBe(16 + 40 + 12)
  })

  it("lays out nested parentId children in local space", () => {
    const parent = frame({ id: "f", x: 40, y: 40 })
    const shapes = [
      parent,
      box({ id: "a", y: 80, parentId: "f", x: 8 }),
      box({ id: "b", y: 10, parentId: "f", x: 8 }),
    ]
    const next = applyAutoLayoutToChildren(parent, shapes)
    const a = next.find((s) => s.id === "a")!
    const b = next.find((s) => s.id === "b")!
    expect(b.y).toBe(16)
    expect(a.y).toBe(16 + 40 + 12)
    expect(b.x).toBe(16)
  })

  it("hugs the frame to stacked children", () => {
    const parent = frame({
      id: "f",
      layout: { ...defaultLayout("vertical"), primarySizing: "hug" },
    })
    const shapes = [parent, box({ id: "a", y: 20 }), box({ id: "b", y: 80 })]
    const next = applyAutoLayoutToChildren(parent, shapes)
    const hugged = next.find((s) => s.id === "f")!
    expect(hugged.h).toBe(16 + 40 + 12 + 40 + 16)
  })
})
