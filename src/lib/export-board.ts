import type { DesignFile, Shape } from "./types"
import { safeImageHref, safePathData } from "./safe-url"
import { sanitizeSvgMarkup } from "./svg-sanitize"

function finite(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function safeShape(s: Shape): Shape {
  return {
    ...s,
    x: finite(s.x),
    y: finite(s.y),
    w: Math.max(0, finite(s.w, 1)),
    h: Math.max(0, finite(s.h, 1)),
    opacity: Math.min(1, Math.max(0, finite(s.opacity, 1))),
    rotation: finite(s.rotation, 0),
    strokeWidth: Math.max(0, finite(s.strokeWidth, 0)),
    radius: Math.max(0, finite(s.radius, 0)),
    fontSize: s.fontSize !== undefined ? finite(s.fontSize, 28) : undefined,
    fontWeight: s.fontWeight !== undefined ? finite(s.fontWeight, 600) : undefined,
    letterSpacing:
      s.letterSpacing !== undefined ? finite(s.letterSpacing, 0) : undefined,
    lineHeight: s.lineHeight !== undefined ? finite(s.lineHeight, 1.2) : undefined,
    fontStyle: s.fontStyle === "italic" ? "italic" : "normal",
    booleanFillRule: s.booleanFillRule === "evenodd" ? "evenodd" : "nonzero",
  }
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function starPoints(w: number, h: number, ox = 0, oy = 0): string {
  const cx = ox + w / 2
  const cy = oy + h / 2
  const outerR = Math.min(w, h) / 2
  const innerR = outerR * 0.44
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(" ")
}

export function trianglePoints(w: number, h: number, ox = 0, oy = 0): string {
  return `${(ox + w / 2).toFixed(1)},${oy.toFixed(1)} ${(ox + w).toFixed(1)},${(oy + h).toFixed(1)} ${ox.toFixed(1)},${(oy + h).toFixed(1)}`
}

export function hexagonPoints(w: number, h: number, ox = 0, oy = 0): string {
  const cx = ox + w / 2
  const cy = oy + h / 2
  const rx = w / 2
  const ry = h / 2
  const pts: string[] = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    pts.push(`${(cx + rx * Math.cos(angle)).toFixed(1)},${(cy + ry * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(" ")
}

export function diamondPoints(w: number, h: number, ox = 0, oy = 0): string {
  return `${(ox + w / 2).toFixed(1)},${oy.toFixed(1)} ${(ox + w).toFixed(1)},${(oy + h / 2).toFixed(1)} ${(ox + w / 2).toFixed(1)},${(oy + h).toFixed(1)} ${ox.toFixed(1)},${(oy + h / 2).toFixed(1)}`
}

export function arrowPoints(w: number, h: number, ox = 0, oy = 0): string {
  const midY = oy + h / 2
  const shaft = h * 0.28
  const head = w * 0.38
  return [
    `${ox.toFixed(1)},${(midY - shaft).toFixed(1)}`,
    `${(ox + w - head).toFixed(1)},${(midY - shaft).toFixed(1)}`,
    `${(ox + w - head).toFixed(1)},${oy.toFixed(1)}`,
    `${(ox + w).toFixed(1)},${midY.toFixed(1)}`,
    `${(ox + w - head).toFixed(1)},${(oy + h).toFixed(1)}`,
    `${(ox + w - head).toFixed(1)},${(midY + shaft).toFixed(1)}`,
    `${ox.toFixed(1)},${(midY + shaft).toFixed(1)}`,
  ].join(" ")
}

export function heartPath(w: number, h: number, ox = 0, oy = 0): string {
  const x = ox
  const y = oy
  return [
    `M ${x + w / 2} ${y + h * 0.35}`,
    `C ${x + w / 2} ${y + h * 0.1}, ${x} ${y + h * 0.1}, ${x} ${y + h * 0.35}`,
    `C ${x} ${y + h * 0.58}, ${x + w / 2} ${y + h * 0.82}, ${x + w / 2} ${y + h}`,
    `C ${x + w / 2} ${y + h * 0.82}, ${x + w} ${y + h * 0.58}, ${x + w} ${y + h * 0.35}`,
    `C ${x + w} ${y + h * 0.1}, ${x + w / 2} ${y + h * 0.1}, ${x + w / 2} ${y + h * 0.35}`,
    "Z",
  ].join(" ")
}

function shapeToSvg(raw: Shape, ox: number, oy: number): string {
  const s = safeShape(raw)
  if (s.visible === false) return ""
  const x = s.x - ox
  const y = s.y - oy
  const cx = x + s.w / 2
  const cy = y + s.h / 2
  const rot = s.rotation ? ` transform="rotate(${s.rotation} ${cx} ${cy})"` : ""
  const strokeAttr =
    s.strokeWidth > 0 && s.stroke !== "transparent"
      ? ` stroke="${esc(s.stroke)}" stroke-width="${s.strokeWidth}"`
      : ""

  if (s.type === "ellipse") {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${s.w / 2}" ry="${s.h / 2}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "triangle") {
    return `<polygon points="${trianglePoints(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "star") {
    return `<polygon points="${starPoints(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "hexagon") {
    return `<polygon points="${hexagonPoints(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "diamond") {
    return `<polygon points="${diamondPoints(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "arrow") {
    return `<polygon points="${arrowPoints(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "heart") {
    return `<path d="${heartPath(s.w, s.h, x, y)}" fill="${esc(s.fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "line") {
    const lineColor = s.stroke && s.stroke !== "transparent" ? s.stroke : s.fill
    return `<line x1="${x}" y1="${cy}" x2="${x + s.w}" y2="${cy}" stroke="${esc(lineColor)}" stroke-width="${Math.max(2, s.strokeWidth || s.h)}" stroke-linecap="round" opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "path" && s.pathData) {
    const rule = s.booleanFillRule ?? "nonzero"
    return `<path d="${esc(safePathData(s.pathData))}" transform="translate(${x} ${y})" fill="${esc(s.fill)}" fill-rule="${rule}"${strokeAttr} opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "image" && s.src) {
    const href = safeImageHref(s.src)
    if (!href) {
      return `<rect x="${x}" y="${y}" width="${s.w}" height="${s.h}" fill="#2a2a34" opacity="${s.opacity}"${rot} />`
    }
    return `<image href="${esc(href)}" x="${x}" y="${y}" width="${s.w}" height="${s.h}" preserveAspectRatio="xMidYMid slice" opacity="${s.opacity}"${rot} />`
  }

  if (s.type === "text") {
    const fontSize = s.fontSize ?? 28
    const lh = (s.lineHeight ?? 1.2) * fontSize
    const fill = s.fill === "transparent" ? "#f4f4f7" : s.fill
    const anchor =
      s.textAlign === "center"
        ? "middle"
        : s.textAlign === "right"
          ? "end"
          : "start"
    const tx =
      s.textAlign === "center"
        ? x + s.w / 2
        : s.textAlign === "right"
          ? x + s.w
          : x + 4
    const lines = (s.text ?? "").split("\n")
    const tspans = lines
      .map(
        (line, i) =>
          `<tspan x="${tx}" y="${y + fontSize + i * lh}">${esc(line || " ")}</tspan>`
      )
      .join("")
    const fontFamily = (s.fontFamily ?? "sans-serif").replace(/var\([^)]+\),?\s*/g, "") || "sans-serif"
    return `<text fill="${esc(fill)}" font-size="${fontSize}" font-weight="${s.fontWeight ?? 600}" font-style="${s.fontStyle ?? "normal"}" font-family="${esc(fontFamily)}" text-anchor="${anchor}" letter-spacing="${s.letterSpacing ?? 0}" opacity="${s.opacity}"${rot}>${tspans}</text>`
  }

  const fill = s.type === "frame" ? s.fill || "#ffffff" : s.fill
  // CSS gradients aren't valid SVG fills — fall back to solid fill for export.
  return `<rect x="${x}" y="${y}" width="${s.w}" height="${s.h}" rx="${s.type === "frame" ? 0 : s.radius}" fill="${esc(fill)}"${strokeAttr} opacity="${s.opacity}"${rot} />`
}

function resolveExportBoard(file: DesignFile): Shape | undefined {
  const frames = file.shapes.filter((s) => s.type === "frame")
  if (file.activeBoardId) {
    const match = frames.find((s) => s.id === file.activeBoardId)
    if (match) return match
  }
  return frames[0]
}

function shapeOverlapsBoard(shape: Shape, board: Shape): boolean {
  if (shape.id === board.id) return true
  if (shape.type === "frame") return false
  return !(
    shape.x + shape.w < board.x ||
    shape.y + shape.h < board.y ||
    shape.x > board.x + board.w ||
    shape.y > board.y + board.h
  )
}

export function buildBoardSvg(file: DesignFile): { svg: string; width: number; height: number } {
  const frame = resolveExportBoard(file)
  const ox = frame?.x ?? 0
  const oy = frame?.y ?? 0
  const width = Math.max(1, Math.round(frame?.w ?? 720))
  const height = Math.max(1, Math.round(frame?.h ?? 480))

  const exportShapes = frame
    ? file.shapes.filter((s) => shapeOverlapsBoard(s, frame))
    : file.shapes

  const body = exportShapes.map((s) => shapeToSvg(s, ox, oy)).filter(Boolean).join("\n  ")

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <clipPath id="board-clip">
      <rect x="0" y="0" width="${width}" height="${height}" />
    </clipPath>
  </defs>
  <g clip-path="url(#board-clip)">
    ${body}
  </g>
</svg>`

  return { svg, width, height }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function slug(name: string) {
  return (name || "design").trim().replace(/\s+/g, "-").toLowerCase()
}

export function exportFileJson(file: DesignFile) {
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  })
  downloadBlob(blob, `${slug(file.name)}.lunacy.json`)
}

export function exportFileSvg(file: DesignFile) {
  const { svg } = buildBoardSvg(file)
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
  downloadBlob(blob, `${slug(file.name)}.svg`)
}

export async function copyFileSvg(file: DesignFile): Promise<boolean> {
  const { svg } = buildBoardSvg(file)
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const item = new ClipboardItem({
        "text/plain": new Blob([svg], { type: "text/plain" }),
        "image/svg+xml": new Blob([svg], { type: "image/svg+xml" }),
      })
      await navigator.clipboard.write([item])
      return true
    }
    await navigator.clipboard.writeText(svg)
    return true
  } catch {
    try {
      await navigator.clipboard.writeText(svg)
      return true
    } catch {
      return false
    }
  }
}

export function printFileSvg(file: DesignFile) {
  const { svg, width, height } = buildBoardSvg(file)
  const clean = sanitizeSvgMarkup(svg)
  const win = window.open("", "_blank", "noopener,noreferrer")
  if (!win) return
  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(file.name)} — print</title>
  <style>
    @page { margin: 12mm; size: auto; }
    html, body { margin: 0; padding: 0; background: #fff; }
    .sheet { display: grid; place-items: center; min-height: 100vh; padding: 16px; }
    svg { max-width: 100%; height: auto; }
    @media print {
      .sheet { min-height: auto; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="sheet">${clean.replace(
    `width="${width}" height="${height}"`,
    `width="${width}" height="${height}" style="width:min(100%,${width}px)"`,
  )}</div>
  <script>window.onload = () => { window.focus(); window.print(); }</script>
</body>
</html>`)
  win.document.close()
}

export async function exportFilePng(file: DesignFile, scale = 2) {
  const { svg, width, height } = buildBoardSvg(file)
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
  const url = URL.createObjectURL(svgBlob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = url
    })
    const canvas = document.createElement("canvas")
    canvas.width = width * scale
    canvas.height = height * scale
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.scale(scale, scale)
    ctx.drawImage(img, 0, 0, width, height)
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    )
    if (pngBlob) {
      downloadBlob(pngBlob, `${slug(file.name)}.png`)
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
