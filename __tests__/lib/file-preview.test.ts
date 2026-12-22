import { describe, expect, it } from "vitest"
import { buildFilePreviewSvg, filePreviewIsEmpty } from "@convex/filePreview"

describe("file preview", () => {
  it("renders the first board and nested layers", () => {
    const svg = buildFilePreviewSvg([
      {
        id: "b",
        type: "frame",
        x: 40,
        y: 20,
        w: 400,
        h: 300,
        fill: "#ffffff",
      },
      {
        id: "r",
        type: "rect",
        x: 60,
        y: 40,
        w: 80,
        h: 40,
        fill: "#ff3270",
        radius: 8,
      },
      {
        id: "t",
        type: "text",
        x: 60,
        y: 100,
        w: 120,
        h: 24,
        fill: "#121216",
        text: "Hello <world>",
        fontSize: 18,
      },
    ])
    expect(svg).toContain('viewBox="0 0 400 300"')
    expect(svg).toContain('fill="#ffffff"')
    expect(svg).toContain('fill="#ff3270"')
    expect(svg).toContain("Hello &lt;world&gt;")
  })

  it("treats a board-only file as empty", () => {
    expect(
      filePreviewIsEmpty([{ id: "b", type: "frame", x: 0, y: 0, w: 10, h: 10 }]),
    ).toBe(true)
    expect(
      filePreviewIsEmpty([
        { id: "b", type: "frame" },
        { id: "r", type: "rect" },
      ]),
    ).toBe(false)
  })
})
