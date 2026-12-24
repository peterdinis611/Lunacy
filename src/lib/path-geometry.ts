import type { Shape } from "./types"

export type PathPoint = {
  x: number
  y: number
  /** Incoming / quadratic handle. */
  cx?: number
  cy?: number
  /** Outgoing cubic handle. */
  cx2?: number
  cy2?: number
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
  let prev = first!
  for (const p of rest) {
    const cubic =
      p.kind === "curve" &&
      prev.cx2 != null &&
      prev.cy2 != null &&
      p.cx != null &&
      p.cy != null
    if (cubic) {
      d += `C${prev.cx2} ${prev.cy2} ${p.cx} ${p.cy} ${p.x} ${p.y}`
    } else if (p.kind === "curve" && p.cx != null && p.cy != null) {
      d += `Q${p.cx} ${p.cy} ${p.x} ${p.y}`
    } else {
      d += `L${p.x} ${p.y}`
    }
    prev = p
  }
  if (closed && points.length > 1) {
    const start = points[0]!
    const last = points[points.length - 1]!
    if (
      last.kind === "curve" &&
      last.cx2 != null &&
      last.cy2 != null &&
      start.cx != null &&
      start.cy != null
    ) {
      d += `C${last.cx2} ${last.cy2} ${start.cx} ${start.cy} ${start.x} ${start.y}`
    }
    d += "Z"
  } else if (closed) {
    d += "Z"
  }
  return d
}

export function pathBounds(d: string): { x: number; y: number; w: number; h: number } {
  const nums = [...d.matchAll(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)].map((m) => Number(m[0]))
  if (nums.length < 2) return { x: 0, y: 0, w: 8, h: 8 }
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i + 1 < nums.length; i += 2) {
    xs.push(nums[i]!)
    ys.push(nums[i + 1]!)
  }
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const maxX = Math.max(...xs)
  const maxY = Math.max(...ys)
  return {
    x: minX,
    y: minY,
    w: Math.max(8, maxX - minX),
    h: Math.max(8, maxY - minY),
  }
}

const PATH_ARITY: Record<string, number> = {
  M: 2,
  L: 2,
  T: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  A: 7,
  Z: 0,
}

type PathCmd = { cmd: string; nums: number[] }

function parsePathCommands(d: string): PathCmd[] {
  const tokens = d.match(/[MmLlHhVvCcSsQqTtAaZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? []
  const out: PathCmd[] = []
  let cmd = ""
  let nums: number[] = []
  const flush = () => {
    if (!cmd) return
    const arity = PATH_ARITY[cmd.toUpperCase()] ?? 0
    if (arity === 0) {
      out.push({ cmd, nums: [] })
      return
    }
    for (let i = 0; i + arity <= nums.length; i += arity) {
      const nextCmd =
        i > 0 && cmd === "M" ? "L" : i > 0 && cmd === "m" ? "l" : cmd
      out.push({ cmd: nextCmd, nums: nums.slice(i, i + arity) })
    }
  }
  for (const token of tokens) {
    if (/^[MmLlHhVvCcSsQqTtAaZz]$/.test(token)) {
      flush()
      cmd = token
      nums = []
    } else {
      nums.push(Number(token))
    }
  }
  flush()
  return out
}

function collectPathPoints(d: string): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = []
  let cx = 0
  let cy = 0
  let sx = 0
  let sy = 0
  let first = true
  for (const { cmd, nums } of parsePathCommands(d)) {
    const rel = cmd === cmd.toLowerCase()
    const kind = cmd.toUpperCase()
    const abs = (x: number, y: number) =>
      rel && !first ? { x: cx + x, y: cy + y } : { x, y }
    if (kind === "Z") {
      cx = sx
      cy = sy
      first = false
      continue
    }
    if (kind === "H") {
      cx = rel && !first ? cx + nums[0]! : nums[0]!
      pts.push({ x: cx, y: cy })
      first = false
      continue
    }
    if (kind === "V") {
      cy = rel && !first ? cy + nums[0]! : nums[0]!
      pts.push({ x: cx, y: cy })
      first = false
      continue
    }
    if (kind === "A") {
      const end = abs(nums[5]!, nums[6]!)
      cx = end.x
      cy = end.y
      pts.push({ x: cx, y: cy })
      first = false
      continue
    }
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const p = abs(nums[i]!, nums[i + 1]!)
      pts.push(p)
      if (i + 2 >= nums.length) {
        cx = p.x
        cy = p.y
      }
    }
    if (kind === "M") {
      sx = cx
      sy = cy
    }
    first = false
  }
  return pts
}

/** Bounds that respect H/V/A commands and relative path segments. */
export function pathWorldBounds(d: string): {
  x: number
  y: number
  w: number
  h: number
} {
  const pts = collectPathPoints(d)
  if (pts.length === 0) return { x: 0, y: 0, w: 8, h: 8 }
  const minX = Math.min(...pts.map((p) => p.x))
  const minY = Math.min(...pts.map((p) => p.y))
  const maxX = Math.max(...pts.map((p) => p.x))
  const maxY = Math.max(...pts.map((p) => p.y))
  return {
    x: minX,
    y: minY,
    w: Math.max(2, maxX - minX),
    h: Math.max(2, maxY - minY),
  }
}

/** Shift absolute path coordinates; relative segments stay as deltas. */
export function shiftAbsolutePath(d: string, dx: number, dy: number): string {
  const cmds = parsePathCommands(d)
  let first = true
  return cmds
    .map(({ cmd, nums }) => {
      const rel = cmd === cmd.toLowerCase()
      const kind = cmd.toUpperCase()
      if (kind === "Z") {
        first = false
        return cmd
      }
      const treatAbs = !rel || first
      let shifted = nums
      if (treatAbs) {
        if (kind === "H") shifted = [nums[0]! + dx]
        else if (kind === "V") shifted = [nums[0]! + dy]
        else if (kind === "A") {
          shifted = [...nums]
          shifted[5] = nums[5]! + dx
          shifted[6] = nums[6]! + dy
        } else {
          shifted = nums.map((n, i) => n + (i % 2 === 0 ? dx : dy))
        }
      }
      first = false
      return `${cmd}${shifted.join(" ")}`
    })
    .join("")
}

/** Move a path into local 0..w / 0..h space for canvas rendering. */
export function localizePathData(d: string): {
  pathData: string
  x: number
  y: number
  w: number
  h: number
} {
  const box = pathWorldBounds(d)
  return {
    pathData: shiftAbsolutePath(d, -box.x, -box.y),
    ...box,
  }
}

export function boundsOfPoints(points: PathPoint[]) {
  if (points.length === 0) return { x: 0, y: 0, w: 8, h: 8 }
  const xs = points.flatMap((p) => [p.x, p.cx, p.cx2].filter((n): n is number => n != null))
  const ys = points.flatMap((p) => [p.y, p.cy, p.cy2].filter((n): n is number => n != null))
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return {
    x: minX,
    y: minY,
    w: Math.max(8, Math.max(...xs) - minX),
    h: Math.max(8, Math.max(...ys) - minY),
  }
}

/** Translate local path into board space for combining multiple shapes. */
export function translatePath(d: string, dx: number, dy: number): string {
  return d.replace(
    /([MLQC])([^MLQCZ]*)/gi,
    (_, cmd: string, rest: string) => {
      const nums = [...rest.matchAll(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)].map((m) =>
        Number(m[0]),
      )
      const shifted = nums.map((n, i) => n + (i % 2 === 0 ? dx : dy))
      return `${cmd}${shifted.join(" ")}`
    },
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
