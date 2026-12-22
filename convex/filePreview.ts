/** Compact SVG thumbnail for workspace cards. Convex-safe, no DOM. */

type LooseShape = {
  id?: string
  type?: string
  x?: number
  y?: number
  w?: number
  h?: number
  fill?: string
  gradient?: string
  stroke?: string
  strokeWidth?: number
  radius?: number
  opacity?: number
  rotation?: number
  visible?: boolean
  text?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: number
  textAlign?: string
  pathData?: string
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function num(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function asShapes(raw: unknown): LooseShape[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((s): s is LooseShape => Boolean(s) && typeof s === "object")
}

function overlaps(shape: LooseShape, board: LooseShape) {
  if (shape.id && board.id && shape.id === board.id) return true
  if (shape.type === "frame") return false
  const sx = num(shape.x, 0)
  const sy = num(shape.y, 0)
  const sw = num(shape.w, 0)
  const sh = num(shape.h, 0)
  const bx = num(board.x, 0)
  const by = num(board.y, 0)
  const bw = num(board.w, 720)
  const bh = num(board.h, 480)
  return !(sx + sw < bx || sy + sh < by || sx > bx + bw || sy > by + bh)
}

function paint(shape: LooseShape) {
  const fill = shape.fill && shape.fill !== "transparent" ? shape.fill : "#ff3270"
  if (shape.gradient && /^#|^rgb|^hsl/i.test(shape.gradient)) return shape.gradient
  return fill
}

function shapeMarkup(shape: LooseShape, ox: number, oy: number) {
  if (shape.visible === false) return ""
  const x = num(shape.x, 0) - ox
  const y = num(shape.y, 0) - oy
  const w = Math.max(1, num(shape.w, 8))
  const h = Math.max(1, num(shape.h, 8))
  const opacity = num(shape.opacity, 1)
  const fill = esc(paint(shape))
  const strokeWidth = num(shape.strokeWidth, 0)
  const stroke =
    strokeWidth > 0 && shape.stroke && shape.stroke !== "transparent"
      ? ` stroke="${esc(shape.stroke)}" stroke-width="${strokeWidth}"`
      : ""
  const rot = shape.rotation
    ? ` transform="rotate(${shape.rotation} ${x + w / 2} ${y + h / 2})"`
    : ""

  if (shape.type === "ellipse") {
    return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`
  }
  if (shape.type === "text") {
    const fontSize = Math.max(8, num(shape.fontSize, 16))
    const label = esc((shape.text ?? "").slice(0, 48) || " ")
    return `<text x="${x + 2}" y="${y + fontSize}" fill="${fill}" font-size="${fontSize}" font-weight="${num(shape.fontWeight, 600)}" font-family="sans-serif" opacity="${opacity}"${rot}>${label}</text>`
  }
  if (shape.type === "path" && shape.pathData) {
    return `<path d="${esc(shape.pathData.replace(/[<>]/g, "").slice(0, 20_000))}" transform="translate(${x} ${y})" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`
  }
  if (shape.type === "line") {
    const color = esc(
      shape.stroke && shape.stroke !== "transparent" ? shape.stroke : paint(shape),
    )
    return `<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="${color}" stroke-width="${Math.max(2, strokeWidth || h)}" stroke-linecap="round" opacity="${opacity}"${rot} />`
  }
  if (shape.type === "image") {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${num(shape.radius, 0)}" fill="#2a2a34"${stroke} opacity="${opacity}"${rot} />`
  }
  const radius = shape.type === "frame" ? 0 : num(shape.radius, 0)
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`
}

export function buildFilePreviewSvg(rawShapes: unknown): string {
  const shapes = asShapes(rawShapes)
  const frames = shapes.filter((s) => s.type === "frame")
  const board = frames[0]
  const ox = num(board?.x, 0)
  const oy = num(board?.y, 0)
  const width = Math.max(1, Math.round(num(board?.w, 720)))
  const height = Math.max(1, Math.round(num(board?.h, 480)))
  const visible = (board ? shapes.filter((s) => overlaps(s, board)) : shapes).slice(
    0,
    48,
  )
  const body = visible.map((s) => shapeMarkup(s, ox, oy)).filter(Boolean).join("")
  const bg = board ? esc(paint(board)) : "#1a1a22"

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><rect width="${width}" height="${height}" fill="${bg}"/>${body}</svg>`
}

export function filePreviewIsEmpty(rawShapes: unknown) {
  const shapes = asShapes(rawShapes)
  return shapes.filter((s) => s.type !== "frame").length === 0
}
