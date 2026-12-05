import type { Shape } from "./types"

export type PathPoint = {
  x: number
  y: number
  /** Optional cubic bezier handle (absolute). */
  cx?: number
  cy?: number
  kind?: "line" | "curve"
}

/** Axis-aligned rounded rect as SVG path (local 0..w, 0..h). */
export function rectPath(w: number, h: number, r = 0): string {
  const rr = Math.min(r, w / 2, h / 2)
  if (rr <= 0) return `M0 0H${w}V${h}H0Z`
  return `M${rr} 0H${w - rr}A${rr} ${rr} 0 0 1 ${w} ${rr}V${h - rr}A${rr} ${rr} 0 0 1 ${w - rr} ${h}H${rr}A${rr} ${rr} 0 0 1 0 ${h - rr}V${rr}A${rr} ${rr} 0 0 1 ${rr} 0Z`
}

export function ellipsePath(w: number, h: number): string {
  const rx = w / 2
  const ry = h / 2
  return `M${rx} 0A${rx} ${ry} 0 1 1 ${rx - 0.01} 0Z`
}

export function shapeToLocalPath(shape: Shape): string {
  if (shape.pathData) return shape.pathData
  switch (shape.type) {
    case "ellipse":
      return ellipsePath(shape.w, shape.h)
    case "path":
      return shape.pathData || pointsToPath(shape.pathPoints ?? [])
    default:
      return rectPath(shape.w, shape.h, shape.radius ?? 0)
  }
}

export function pointsToPath(points: PathPoint[], closed = true): string {
  if (points.length === 0) return ""
  const [first, ...rest] = points
  let d = `M${first!.x} ${first!.y}`
  for (const p of rest) {
    if (p.kind === "curve" && p.cx != null && p.cy != null) {
      d += `Q${p.cx} ${p.cy} ${p.x} ${p.y}`
    } else {
      d += `L${p.x} ${p.y}`
    }
  }
  if (closed) d += "Z"
  return d
}

/** Translate local path into board space for combining multiple shapes. */
export function translatePath(d: string, dx: number, dy: number): string {
  return d.replace(
    /([MLQ])\s*(-?[\d.]+)\s+(-?[\d.]+)/gi,
    (_, cmd: string, x: string, y: string) =>
      `${cmd}${Number(x) + dx} ${Number(y) + dy}`,
  )
}

export function boundsOfShapes(shapes: Shape[]) {
  const minX = Math.min(...shapes.map((s) => s.x))
  const minY = Math.min(...shapes.map((s) => s.y))
  const maxX = Math.max(...shapes.map((s) => s.x + s.w))
  const maxY = Math.max(...shapes.map((s) => s.y + s.h))
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

/**
 * Approximate boolean via SVG evenodd compound path.
 * True computational geometry would need a clipper lib; this ships editable path results.
 */
export function booleanCompoundPath(
  shapes: Shape[],
  op: "union" | "subtract" | "intersect",
): { pathData: string; x: number; y: number; w: number; h: number } {
  const bounds = boundsOfShapes(shapes)
  const parts = shapes.map((s) =>
    translatePath(shapeToLocalPath(s), s.x - bounds.x, s.y - bounds.y),
  )
  if (op === "union") {
    return { pathData: parts.join(" "), ...bounds }
  }
  // subtract / intersect: evenodd (first path ± others)
  const [a, ...rest] = parts
  return {
    pathData: [a, ...rest].join(" "),
    ...bounds,
  }
}

export function distanceBetween(a: Shape, b: Shape) {
  const ax2 = a.x + a.w
  const ay2 = a.y + a.h
  const bx2 = b.x + b.w
  const by2 = b.y + b.h
  const dx = a.x > bx2 ? a.x - bx2 : b.x > ax2 ? b.x - ax2 : 0
  const dy = a.y > by2 ? a.y - by2 : b.y > ay2 ? b.y - ay2 : 0
  return { dx, dy, gapX: dx, gapY: dy }
}
