import { describe, expect, it } from "vitest"
import { createDefaultBoardShapes } from "@/lib/default-board"

describe("createDefaultBoardShapes", () => {
  it("returns a single white frame board", () => {
    const shapes = createDefaultBoardShapes()
    expect(shapes).toHaveLength(1)
    expect(shapes[0]).toMatchObject({
      name: "Board 1",
      type: "frame",
      w: 720,
      h: 480,
      fill: "#ffffff",
      visible: true,
      locked: false,
    })
    expect(shapes[0]?.id).toBeTruthy()
  })

  it("creates unique ids", () => {
    const a = createDefaultBoardShapes()[0]!.id
    const b = createDefaultBoardShapes()[0]!.id
    expect(a).not.toBe(b)
  })
})
