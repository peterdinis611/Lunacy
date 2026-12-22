import { nanoid } from "nanoid"
import { pathBounds } from "./path-geometry"
import { safeImageHref, safePathData } from "./safe-url"
import { sanitizeSvgMarkup } from "./svg-sanitize"
import type { Shape } from "./types"

function attr(el: Element, name: string, fallback = 0) {
  const v = el.getAttribute(name)
  return v != null ? Number(v) : fallback
}

function colorOf(el: Element, key: "fill" | "stroke", fallback: string) {
  const v = el.getAttribute(key)
  if (!v || v === "none") return key === "stroke" ? "transparent" : fallback
  return v
}

/** Parse a subset of SVG into Lunacy shapes (rect, circle, ellipse, text, path, image). */
export function importSvgMarkup(svgText: string): Omit<Shape, "id">[] {
  if (typeof DOMParser === "undefined") return []
  const doc = new DOMParser().parseFromString(
    sanitizeSvgMarkup(svgText),
    "image/svg+xml",
  )
  const root = doc.documentElement
  if (!root || root.nodeName.toLowerCase() !== "svg") return []

  const out: Omit<Shape, "id">[] = []
  const walk = (el: Element) => {
    const tag = el.tagName.toLowerCase()
    if (tag === "rect") {
      out.push({
        type: "rect",
        name: el.getAttribute("id") || "SVG Rect",
        x: attr(el, "x"),
        y: attr(el, "y"),
        w: attr(el, "width", 100),
        h: attr(el, "height", 100),
        fill: colorOf(el, "fill", "#ff3270"),
        stroke: colorOf(el, "stroke", "transparent"),
        strokeWidth: attr(el, "stroke-width", 0),
        radius: attr(el, "rx", 0),
        opacity: Number(el.getAttribute("opacity") ?? 1),
      })
    } else if (tag === "circle") {
      const r = attr(el, "r", 40)
      const cx = attr(el, "cx", r)
      const cy = attr(el, "cy", r)
      out.push({
        type: "ellipse",
        name: el.getAttribute("id") || "SVG Circle",
        x: cx - r,
        y: cy - r,
        w: r * 2,
        h: r * 2,
        fill: colorOf(el, "fill", "#31efb8"),
        stroke: colorOf(el, "stroke", "transparent"),
        strokeWidth: attr(el, "stroke-width", 0),
        radius: 999,
        opacity: Number(el.getAttribute("opacity") ?? 1),
      })
    } else if (tag === "ellipse") {
      const rx = attr(el, "rx", 40)
      const ry = attr(el, "ry", 30)
      const cx = attr(el, "cx", rx)
      const cy = attr(el, "cy", ry)
      out.push({
        type: "ellipse",
        name: el.getAttribute("id") || "SVG Ellipse",
        x: cx - rx,
        y: cy - ry,
        w: rx * 2,
        h: ry * 2,
        fill: colorOf(el, "fill", "#38bdf8"),
        stroke: colorOf(el, "stroke", "transparent"),
        strokeWidth: attr(el, "stroke-width", 0),
        radius: 999,
        opacity: 1,
      })
    } else if (tag === "text") {
      out.push({
        type: "text",
        name: "SVG Text",
        x: attr(el, "x"),
        y: attr(el, "y") - 16,
        w: Math.max(80, (el.textContent?.length ?? 4) * 10),
        h: 28,
        fill: colorOf(el, "fill", "#f4f4f7"),
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 1,
        text: el.textContent ?? "",
        fontSize: attr(el, "font-size", 16) || 16,
      })
    } else if (tag === "path") {
      const d = safePathData(el.getAttribute("d") || "")
      const box = pathBounds(d)
      out.push({
        type: "path",
        name: el.getAttribute("id") || "SVG Path",
        x: box.x,
        y: box.y,
        w: box.w,
        h: box.h,
        fill: colorOf(el, "fill", "#a855f7"),
        stroke: colorOf(el, "stroke", "transparent"),
        strokeWidth: attr(el, "stroke-width", 0),
        radius: 0,
        opacity: 1,
        pathData: d,
        booleanFillRule:
          el.getAttribute("fill-rule") === "evenodd" ? "evenodd" : "nonzero",
      })
    } else if (tag === "image") {
      const href =
        el.getAttribute("href") || el.getAttributeNS("http://www.w3.org/1999/xlink", "href")
      out.push({
        type: "image",
        name: "SVG Image",
        x: attr(el, "x"),
        y: attr(el, "y"),
        w: attr(el, "width", 160),
        h: attr(el, "height", 160),
        fill: "transparent",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 1,
        src: safeImageHref(href) || undefined,
      })
    }
    for (const child of Array.from(el.children)) walk(child)
  }
  walk(root)

  // Offset into board-ish area
  return out.map((s) => ({
    ...s,
    x: (s.x ?? 0) + 80,
    y: (s.y ?? 0) + 80,
  }))
}

/** Figma-ish JSON: { nodes: [{ type, name, x, y, w, h, fill? }] } */
export function importFigmaishJson(raw: string): Omit<Shape, "id">[] {
  try {
    const data = JSON.parse(raw) as {
      nodes?: Array<Record<string, unknown>>
    }
    const nodes = data.nodes ?? []
    return nodes.map((n) => {
      const type = String(n.type || "rect")
      const shapeType =
        type === "TEXT" || type === "text"
          ? "text"
          : type === "ELLIPSE" || type === "ellipse"
            ? "ellipse"
            : type === "FRAME" || type === "frame"
              ? "frame"
              : "rect"
      return {
        type: shapeType as Shape["type"],
        name: String(n.name || shapeType),
        x: Number(n.x ?? 80),
        y: Number(n.y ?? 80),
        w: Number(n.w ?? n.width ?? 120),
        h: Number(n.h ?? n.height ?? 80),
        fill: String(n.fill ?? "#ff3270"),
        stroke: "transparent",
        strokeWidth: 0,
        radius: Number(n.radius ?? 8),
        opacity: 1,
        text: n.characters ? String(n.characters) : undefined,
      }
    })
  } catch {
    return []
  }
}

export function newIds<T extends { id?: string }>(
  shapes: Omit<Shape, "id">[],
): Shape[] {
  return shapes.map((s) => ({ ...s, id: nanoid(8) }) as Shape)
}
