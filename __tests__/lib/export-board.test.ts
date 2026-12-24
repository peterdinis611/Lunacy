import { describe, expect, it } from "vitest"
import {
  arrowPoints,
  buildBoardSvg,
  diamondPoints,
  hexagonPoints,
  starPoints,
  trianglePoints,
} from "@/lib/export-board"
import type { DesignFile, Shape } from "@/lib/types"

function frame(partial: Partial<Shape> = {}): Shape {
  return {
    id: "frame-1",
    name: "Board 1",
    type: "frame",
    x: 40,
    y: 20,
    w: 400,
    h: 300,
    fill: "#ffffff",
    stroke: "#ddd",
    strokeWidth: 1,
    radius: 0,
    opacity: 1,
    rotation: 0,
    shadow: false,
    glow: false,
    blur: 0,
    flipX: false,
    flipY: false,
    blendMode: "normal",
    brightness: 100,
    contrast: 100,
    saturate: 100,
    visible: true,
    locked: false,
    ...partial,
  }
}

describe("geometry helpers", () => {
  it("builds a triangle with three points", () => {
    const points = trianglePoints(100, 80).split(" ")
    expect(points).toHaveLength(3)
    expect(points[0]).toBe("50.0,0.0")
  })

  it("builds a star with ten points", () => {
    expect(starPoints(100, 100).split(" ")).toHaveLength(10)
  })

  it("builds a hexagon with six points", () => {
    expect(hexagonPoints(120, 100).split(" ")).toHaveLength(6)
  })

  it("builds diamond and arrow polygons", () => {
    expect(diamondPoints(80, 80).split(" ")).toHaveLength(4)
    expect(arrowPoints(200, 60).split(" ")).toHaveLength(7)
  })
})

describe("buildBoardSvg", () => {
  it("exports board size from the frame and escapes text", () => {
    const file: DesignFile = {
      id: "file-1",
      name: "Intro",
      updatedAt: 1,
      shapes: [
        frame(),
        {
          ...frame({
            id: "text-1",
            name: "Title",
            type: "text",
            x: 60,
            y: 40,
            w: 200,
            h: 40,
            fill: "#111",
            text: `Hello <world> & "friends"`,
            fontSize: 24,
          }),
        },
      ],
    }

    const { svg, width, height } = buildBoardSvg(file)
    expect(width).toBe(400)
    expect(height).toBe(300)
    expect(svg).toContain('viewBox="0 0 400 300"')
    expect(svg).toContain("Hello &lt;world&gt; &amp; &quot;friends&quot;")
    expect(svg).not.toContain("<world>")
  })

  it("coerces unsafe numeric attributes before export", () => {
    const file: DesignFile = {
      id: "file-3",
      name: "Unsafe",
      updatedAt: 1,
      shapes: [
        frame(),
        {
          ...frame({
            id: "text-2",
            name: "Body",
            type: "text",
            x: 20,
            y: 20,
            w: 180,
            h: 40,
            fill: "#111",
            text: "Safe",
            fontSize: Number.NaN,
            opacity: 4,
            fontStyle: "italic",
          }),
        },
      ],
    }
    const { svg } = buildBoardSvg(file)
    expect(svg).toContain('font-size="28"')
    expect(svg).toContain('opacity="1"')
    expect(svg).toContain('font-style="italic"')
    expect(svg).not.toContain("NaN")
  })

  it("skips hidden shapes", () => {
    const file: DesignFile = {
      id: "file-2",
      name: "Hidden",
      updatedAt: 1,
      shapes: [
        frame(),
        {
          ...frame({
            id: "rect-1",
            name: "Hidden rect",
            type: "rect",
            x: 80,
            y: 80,
            w: 100,
            h: 100,
            fill: "#ff3270",
            visible: false,
          }),
        },
      ],
    }

    const { svg } = buildBoardSvg(file)
    expect(svg).not.toContain("#ff3270")
  })
})
