import { describe, expect, it } from "vitest"
import { safeImageHref, safePathData, safeSvgHref } from "@/lib/safe-url"
import { sanitizeSvgMarkup } from "@/lib/svg-sanitize"
import { importSvgMarkup } from "@/lib/svg-import"
import { buildBoardSvg } from "@/lib/export-board"
import type { DesignFile, Shape } from "@/lib/types"

describe("safe urls", () => {
  it("allows https and data images, blocks javascript", () => {
    expect(safeImageHref("https://picsum.photos/200")).toBe(
      "https://picsum.photos/200",
    )
    expect(safeImageHref("data:image/png;base64,aaaa")).toContain("data:image/png")
    expect(safeImageHref("javascript:alert(1)")).toBeNull()
    expect(safeImageHref("data:text/html,hi")).toBeNull()
    expect(safeImageHref("data:image/svg+xml,<svg></svg>")).toBeNull()
    expect(safeImageHref("https://evil.example/x.png")).toBeNull()
    expect(safeImageHref("http://evil.example/x.png")).toBeNull()
    expect(safeImageHref("http://127.0.0.1:3210/api/storage/abc")).toBe(
      "http://127.0.0.1:3210/api/storage/abc",
    )
  })

  it("strips markup from path data", () => {
    expect(safePathData('M0 0"><script>')).toBe('M0 0"script')
  })

  it("allows in-document fragment refs and same-origin paths", () => {
    expect(safeSvgHref("#mark")).toBe("#mark")
    expect(safeSvgHref("#mark onclick=alert(1)")).toBeNull()
    expect(safeImageHref("/media/logo.png")).toBe("/media/logo.png")
    expect(safeImageHref("//evil.example/x.png")).toBeNull()
    expect(safeImageHref("blob:https://lunacy.app/abc")).toBe(
      "blob:https://lunacy.app/abc",
    )
    expect(safeImageHref("")).toBeNull()
  })
})

describe("svg sanitize", () => {
  it("removes scripts, handlers, and foreignObject", () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect onclick="alert(1)" width="10" height="10"/><foreignObject><div>x</div></foreignObject><image href="javascript:alert(1)" /></svg>`
    const clean = sanitizeSvgMarkup(dirty)
    expect(clean.toLowerCase()).not.toContain("<script")
    expect(clean.toLowerCase()).not.toContain("onclick")
    expect(clean.toLowerCase()).not.toContain("foreignobject")
    expect(clean.toLowerCase()).not.toContain("javascript:")
  })

  it("keeps in-document fragment hrefs", () => {
    const clean = sanitizeSvgMarkup(
      `<svg xmlns="http://www.w3.org/2000/svg"><use href="#mark" /><path d="M0 0h10v10z" /></svg>`,
    )
    expect(clean).toContain('href="#mark"')
  })

  it("drops unsafe image hrefs on import", () => {
    const shapes = importSvgMarkup(
      `<svg xmlns="http://www.w3.org/2000/svg"><image href="javascript:alert(1)" width="20" height="20"/></svg>`,
    )
    expect(shapes[0]?.src).toBeUndefined()
  })
})

describe("export image urls", () => {
  it("does not emit javascript image hrefs", () => {
    const frame: Shape = {
      id: "f",
      type: "frame",
      name: "Board",
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      fill: "#fff",
      stroke: "transparent",
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
    }
    const file: DesignFile = {
      id: "file",
      name: "x",
      updatedAt: 1,
      shapes: [
        frame,
        {
          ...frame,
          id: "img",
          type: "image",
          src: "javascript:alert(1)",
        },
      ],
    }
    const { svg } = buildBoardSvg(file)
    expect(svg).not.toContain("javascript:")
  })

  it("does not interpolate attacker-controlled font styles", () => {
    const frame: Shape = {
      id: "f",
      type: "frame",
      name: "Board",
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      fill: "#fff",
      stroke: "transparent",
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
    }
    const file: DesignFile = {
      id: "file",
      name: "x",
      updatedAt: 1,
      shapes: [
        frame,
        {
          ...frame,
          id: "t",
          type: "text",
          text: "Hi",
          fontStyle: 'normal" /><script>alert(1)</script>' as Shape["fontStyle"],
          opacity: '1" onload="alert(1)' as unknown as number,
        },
      ],
    }
    const { svg } = buildBoardSvg(file)
    expect(svg).not.toContain("<script")
    expect(svg).not.toContain("onload")
  })
})
