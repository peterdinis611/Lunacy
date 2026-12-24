import { describe, expect, it } from "vitest"
import { importSvgMarkup } from "@/lib/svg-import"

describe("importSvgMarkup", () => {
  it("imports rects, lines, polygons, and polylines", () => {
    const shapes = importSvgMarkup(`
      <svg xmlns="http://www.w3.org/2000/svg">
        <rect id="card" x="10" y="12" width="40" height="20" fill="#ff3270" />
        <line x1="0" y1="0" x2="30" y2="10" stroke="#f4f4f7" stroke-width="2" />
        <polygon points="0,0 20,0 10,16" fill="#ffb020" />
        <polyline points="4,4 18,8 6,20" stroke="#31efb8" />
      </svg>
    `)

    expect(shapes.map((s) => s.type)).toEqual(["rect", "path", "path", "path"])
    expect(shapes[0]).toMatchObject({ name: "card", x: 90, y: 92, w: 40, h: 20 })

    const line = shapes[1]!
    expect(line.pathData).toMatch(/^M0 0/)
    expect(line.x).toBe(80)
    expect(line.y).toBe(80)
    expect(line.fill).toBe("transparent")
    expect(line.stroke).toBe("#f4f4f7")

    const polygon = shapes[2]!
    expect(polygon.pathData).toContain("Z")
    expect(polygon.w).toBeGreaterThanOrEqual(20)

    const polyline = shapes[3]!
    expect(polyline.pathData).not.toContain("Z")
    expect(polyline.fill).toBe("transparent")
  })

  it("localizes path coordinates into the shape box", () => {
    const [path] = importSvgMarkup(
      `<svg xmlns="http://www.w3.org/2000/svg"><path d="M10 20 L40 50" fill="#a855f7" /></svg>`,
    )
    expect(path).toMatchObject({ type: "path", x: 90, y: 100, w: 30, h: 30 })
    expect(path?.pathData).toBe("M0 0L30 30")
  })

  it("returns an empty list for invalid markup", () => {
    expect(importSvgMarkup("<div></div>")).toEqual([])
  })
})
