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
        h: 48,
        fill: "#121216",
        text: "Hello <world>",
        fontSize: 18,
      },
    ])
    expect(svg).toContain('viewBox="0 0 400 300"')
    expect(svg).toContain('fill="#ffffff"')
    expect(svg).toContain('fill="#ff3270"')
    expect(svg).toContain("Hello")
    expect(svg).toContain("&lt;world&gt;")
    expect(svg).toContain('width="400"')
    expect(svg).toContain('clip-path="url(#board)"')
  })

  it("keeps triangles, wraps long copy, and reads gradient colors", () => {
    const svg = buildFilePreviewSvg([
      {
        id: "b",
        type: "frame",
        x: 60,
        y: 60,
        w: 900,
        h: 520,
        fill: "#0d2220",
        gradient: "linear-gradient(135deg, #0a201d 0%, #10322c 60%, #141926 100%)",
      },
      {
        id: "tri",
        type: "triangle",
        x: 630,
        y: 148,
        w: 220,
        h: 200,
        fill: "#31efb8",
      },
      {
        id: "copy",
        type: "text",
        x: 144,
        y: 300,
        w: 310,
        h: 130,
        fill: "#f4f4f7",
        text: "Rychlejší předání z designu do kódu se sjednocenými tokeny.",
        fontSize: 22,
        lineHeight: 1.38,
      },
    ])
    expect(svg).toContain('fill="#0a201d"')
    expect(svg).toContain("<polygon")
    expect(svg).not.toContain("<rect x=\"570\"")
    expect(svg).toContain("<tspan")
    expect(svg).toContain("Rychlejší")
    expect(svg).toContain("tokeny.")
  })

  it("escapes markup, skips hidden layers, and draws other shapes", () => {
    const svg = buildFilePreviewSvg([
      {
        id: "b",
        type: "frame",
        x: 0,
        y: 0,
        w: 200,
        h: 120,
        fill: "#111111",
      },
      {
        id: "hidden",
        type: "rect",
        x: 10,
        y: 10,
        w: 20,
        h: 20,
        fill: "#abcdef",
        visible: false,
      },
      {
        id: "star",
        type: "star",
        x: 20,
        y: 20,
        w: 40,
        h: 40,
        fill: "#ffb020",
      },
      {
        id: "hex",
        type: "hexagon",
        x: 70,
        y: 20,
        w: 40,
        h: 40,
        fill: "#31efb8",
      },
      {
        id: "t",
        type: "text",
        x: 10,
        y: 70,
        w: 160,
        h: 40,
        fill: '#fff" onclick="alert(1)',
        text: `<script>alert(1)</script>`,
        fontSize: 14,
      },
    ])
    expect(svg).not.toContain("#abcdef")
    expect(svg).toContain("#ffb020")
    expect(svg).toContain("#31efb8")
    expect(svg).toContain("&lt;script&gt;")
    expect(svg).not.toContain("<script>")
    expect(svg).not.toContain('onclick="alert')
  })

  it("returns a fallback board for invalid input", () => {
    const svg = buildFilePreviewSvg(null)
    expect(svg).toContain('viewBox="0 0 720 480"')
    expect(filePreviewIsEmpty(null)).toBe(true)
    expect(filePreviewIsEmpty("nope")).toBe(true)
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
