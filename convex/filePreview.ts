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
  fontWeight?: number
  textAlign?: string
  lineHeight?: number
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

function firstColor(value: string | undefined) {
  if (!value) return null
  const hex = value.match(/#(?:[0-9a-fA-F]{3,8})\b/)
  if (hex) return hex[0]
  const rgb = value.match(/rgba?\([^)]+\)/i)
  if (rgb) return rgb[0]
  const hsl = value.match(/hsla?\([^)]+\)/i)
  if (hsl) return hsl[0]
  if (/^#|^rgb|^hsl/i.test(value)) return value
  return null
}

function paint(shape: LooseShape) {
  const fromGradient = firstColor(shape.gradient)
  if (fromGradient) return fromGradient
  if (shape.fill && shape.fill !== "transparent") return shape.fill
  return "#ff3270"
}

function rotate(shape: LooseShape, x: number, y: number, w: number, h: number) {
  return shape.rotation
    ? ` transform="rotate(${shape.rotation} ${x + w / 2} ${y + h / 2})"`
    : ""
}

function strokeAttr(shape: LooseShape) {
  const strokeWidth = num(shape.strokeWidth, 0)
  if (strokeWidth <= 0 || !shape.stroke || shape.stroke === "transparent") {
    return ""
  }
  return ` stroke="${esc(shape.stroke)}" stroke-width="${strokeWidth}"`
}

function trianglePoints(w: number, h: number, ox: number, oy: number) {
  return `${ox + w / 2},${oy} ${ox + w},${oy + h} ${ox},${oy + h}`
}

function starPoints(w: number, h: number, ox: number, oy: number) {
  const cx = ox + w / 2
  const cy = oy + h / 2
  const outerR = Math.min(w, h) / 2
  const innerR = outerR * 0.44
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
  }
  return pts.join(" ")
}

function hexagonPoints(w: number, h: number, ox: number, oy: number) {
  const cx = ox + w / 2
  const cy = oy + h / 2
  const pts: string[] = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    pts.push(`${cx + (w / 2) * Math.cos(angle)},${cy + (h / 2) * Math.sin(angle)}`)
  }
  return pts.join(" ")
}

function diamondPoints(w: number, h: number, ox: number, oy: number) {
  return `${ox + w / 2},${oy} ${ox + w},${oy + h / 2} ${ox + w / 2},${oy + h} ${ox},${oy + h / 2}`
}

function arrowPoints(w: number, h: number, ox: number, oy: number) {
  const midY = oy + h / 2
  const shaft = h * 0.28
  const head = w * 0.38
  return [
    `${ox},${midY - shaft}`,
    `${ox + w - head},${midY - shaft}`,
    `${ox + w - head},${oy}`,
    `${ox + w},${midY}`,
    `${ox + w - head},${oy + h}`,
    `${ox + w - head},${midY + shaft}`,
    `${ox},${midY + shaft}`,
  ].join(" ")
}

function heartPath(w: number, h: number, ox: number, oy: number) {
  return [
    `M ${ox + w / 2} ${oy + h * 0.35}`,
    `C ${ox + w / 2} ${oy + h * 0.1}, ${ox} ${oy + h * 0.1}, ${ox} ${oy + h * 0.35}`,
    `C ${ox} ${oy + h * 0.58}, ${ox + w / 2} ${oy + h * 0.82}, ${ox + w / 2} ${oy + h}`,
    `C ${ox + w / 2} ${oy + h * 0.82}, ${ox + w} ${oy + h * 0.58}, ${ox + w} ${oy + h * 0.35}`,
    `C ${ox + w} ${oy + h * 0.1}, ${ox + w / 2} ${oy + h * 0.1}, ${ox + w / 2} ${oy + h * 0.35}`,
    "Z",
  ].join(" ")
}

function wrapText(text: string, width: number, fontSize: number) {
  const maxChars = Math.max(1, Math.floor(width / Math.max(4, fontSize * 0.54)))
  const lines: string[] = []
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      lines.push("")
      continue
    }
    let line = ""
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (next.length > maxChars && line) {
        lines.push(line)
        line = word.length > maxChars ? word.slice(0, maxChars) : word
      } else if (word.length > maxChars) {
        if (line) lines.push(line)
        lines.push(word.slice(0, maxChars))
        line = ""
      } else {
        line = next
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

function textMarkup(
  shape: LooseShape,
  x: number,
  y: number,
  w: number,
  h: number,
  clipId: string,
) {
  const fontSize = Math.max(8, num(shape.fontSize, 16))
  const lineHeight = Math.max(0.9, num(shape.lineHeight, 1.2))
  const maxLines = Math.max(1, Math.floor(h / (fontSize * lineHeight)))
  const raw = (shape.text ?? "").slice(0, 480)
  const lines = wrapText(raw, Math.max(8, w - 4), fontSize).slice(0, maxLines)
  const align = shape.textAlign === "center" || shape.textAlign === "right"
    ? shape.textAlign
    : "left"
  const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start"
  const tx =
    align === "center" ? x + w / 2 : align === "right" ? x + w - 2 : x + 2
  const fill = esc(paint(shape))
  const opacity = num(shape.opacity, 1)
  const tspans = lines
    .map((line, index) => {
      const dy = index === 0 ? fontSize : fontSize * lineHeight
      return `<tspan x="${tx}" dy="${dy}">${esc(line || " ")}</tspan>`
    })
    .join("")
  return `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${clipId})"${rotate(shape, x, y, w, h)}><text x="${tx}" y="${y}" fill="${fill}" font-size="${fontSize}" font-weight="${num(shape.fontWeight, 600)}" font-family="Outfit, ui-sans-serif, sans-serif" text-anchor="${anchor}" opacity="${opacity}">${tspans}</text></g>`
}

function shapeMarkup(shape: LooseShape, ox: number, oy: number, index: number) {
  if (shape.visible === false) return { defs: "", body: "" }
  const x = num(shape.x, 0) - ox
  const y = num(shape.y, 0) - oy
  const w = Math.max(1, num(shape.w, 8))
  const h = Math.max(1, num(shape.h, 8))
  const opacity = num(shape.opacity, 1)
  const fill = esc(paint(shape))
  const stroke = strokeAttr(shape)
  const rot = rotate(shape, x, y, w, h)

  if (shape.type === "text") {
    const clipId = `t${index}`
    const markup = textMarkup(shape, x, y, w, h, clipId)
    const split = markup.indexOf("<g ")
    return { defs: markup.slice(0, split), body: markup.slice(split) }
  }
  if (shape.type === "ellipse") {
    return {
      defs: "",
      body: `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "triangle") {
    return {
      defs: "",
      body: `<polygon points="${trianglePoints(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "star") {
    return {
      defs: "",
      body: `<polygon points="${starPoints(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "hexagon") {
    return {
      defs: "",
      body: `<polygon points="${hexagonPoints(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "diamond") {
    return {
      defs: "",
      body: `<polygon points="${diamondPoints(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "arrow") {
    return {
      defs: "",
      body: `<polygon points="${arrowPoints(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "heart") {
    return {
      defs: "",
      body: `<path d="${heartPath(w, h, x, y)}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "path" && shape.pathData) {
    return {
      defs: "",
      body: `<path d="${esc(shape.pathData.replace(/[<>]/g, "").slice(0, 20_000))}" transform="translate(${x} ${y})" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "line") {
    const color = esc(
      shape.stroke && shape.stroke !== "transparent" ? shape.stroke : paint(shape),
    )
    return {
      defs: "",
      body: `<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="${color}" stroke-width="${Math.max(2, num(shape.strokeWidth, 0) || h)}" stroke-linecap="round" opacity="${opacity}"${rot} />`,
    }
  }
  if (shape.type === "image") {
    return {
      defs: "",
      body: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${num(shape.radius, 0)}" fill="#2a2a34"${stroke} opacity="${opacity}"${rot} />`,
    }
  }
  const radius = shape.type === "frame" ? 0 : num(shape.radius, 0)
  return {
    defs: "",
    body: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"${stroke} opacity="${opacity}"${rot} />`,
  }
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
  const parts = visible.map((s, index) => shapeMarkup(s, ox, oy, index))
  const defs = parts.map((part) => part.defs).filter(Boolean).join("")
  const body = parts.map((part) => part.body).filter(Boolean).join("")
  const bg = board ? esc(paint(board)) : "#1a1a22"

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="board"><rect width="${width}" height="${height}"/></clipPath>${defs}</defs><rect width="${width}" height="${height}" fill="${bg}"/><g clip-path="url(#board)">${body}</g></svg>`
}

export function filePreviewIsEmpty(rawShapes: unknown) {
  const shapes = asShapes(rawShapes)
  return shapes.filter((s) => s.type !== "frame").length === 0
}
