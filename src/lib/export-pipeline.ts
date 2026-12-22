import type { DesignFile, Shape } from "./types"
import { buildBoardSvg, exportFilePng, exportFileSvg } from "./export-board"
import { sanitizeSvgMarkup } from "./svg-sanitize"

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}
import { resolveShapePaint, tokensToCss } from "./tokens"

function slug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48) || "export"
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function selectionToCss(
  shapes: Shape[],
  tokens?: DesignFile["tokens"],
  mode?: DesignFile["tokenMode"],
): string {
  return shapes
    .map((s) => {
      const paint = resolveShapePaint(s, tokens, mode ?? "light")
      const lines = [
        `/* ${s.name} */`,
        `.layer-${slug(s.name)} {`,
        `  width: ${Math.round(s.w)}px;`,
        `  height: ${Math.round(s.h)}px;`,
        `  background: ${s.gradient || paint.fill};`,
        paint.stroke !== "transparent"
          ? `  border: ${s.strokeWidth}px solid ${paint.stroke};`
          : null,
        paint.radius ? `  border-radius: ${paint.radius}px;` : null,
        s.opacity < 1 ? `  opacity: ${s.opacity};` : null,
        s.type === "text"
          ? `  font: ${s.fontWeight ?? 400} ${s.fontSize ?? 16}px/${s.lineHeight ?? 1.2} ${paint.fontFamily ?? "sans-serif"};`
          : null,
        `}`,
      ].filter(Boolean)
      return lines.join("\n")
    })
    .join("\n\n")
}

export function selectionToTailwind(
  shapes: Shape[],
  tokens?: DesignFile["tokens"],
  mode?: DesignFile["tokenMode"],
): string {
  return shapes
    .map((s) => {
      const paint = resolveShapePaint(s, tokens, mode ?? "light")
      const classes = [
        `w-[${Math.round(s.w)}px]`,
        `h-[${Math.round(s.h)}px]`,
        paint.radius ? `rounded-[${paint.radius}px]` : null,
        s.opacity < 1 ? `opacity-[${s.opacity}]` : null,
        s.type === "text" ? `text-[${s.fontSize ?? 16}px]` : null,
      ].filter(Boolean)
      return `<!-- ${s.name} fill:${paint.fill} -->\n<div class="${classes.join(" ")}"></div>`
    })
    .join("\n\n")
}

export async function exportNamedSlices(file: DesignFile) {
  const slices = file.shapes.filter((s) => s.exportSlice && s.type !== "frame")
  if (slices.length === 0) {
    await exportFilePng(file)
    exportFileSvg(file)
    return 0
  }
  const board =
    (file.activeBoardId
      ? file.shapes.find(
          (s) => s.id === file.activeBoardId && s.type === "frame",
        )
      : undefined) ?? file.shapes.find((s) => s.type === "frame")
  for (const slice of slices) {
    const mini: DesignFile = {
      ...file,
      name: slice.exportName || slice.name,
      shapes: [
        {
          ...(board ?? file.shapes.find((s) => s.type === "frame")!),
          w: slice.w + 40,
          h: slice.h + 40,
          x: 0,
          y: 0,
        },
        { ...slice, x: 20, y: 20 },
      ],
    }
    await exportFilePng(mini)
    exportFileSvg(mini)
  }
  return slices.length
}

export async function copyCssSnippet(file: DesignFile, shapeIds: string[]) {
  const shapes = file.shapes.filter((s) => shapeIds.includes(s.id))
  const css = selectionToCss(shapes, file.tokens, file.tokenMode)
  await navigator.clipboard.writeText(css)
  return css
}

export async function copyTailwindSnippet(file: DesignFile, shapeIds: string[]) {
  const shapes = file.shapes.filter((s) => shapeIds.includes(s.id))
  const tw = selectionToTailwind(shapes, file.tokens, file.tokenMode)
  await navigator.clipboard.writeText(tw)
  return tw
}

export function fileTokensCss(file: DesignFile) {
  return tokensToCss(file.tokens, file.tokenMode ?? "light")
}

export async function copyTokenCss(file: DesignFile) {
  const css = fileTokensCss(file)
  await navigator.clipboard.writeText(css)
  return css
}

/** Lightweight PDF via print stylesheet (no jspdf dependency). */
export function exportPdfPreset(file: DesignFile) {
  const { svg, width, height } = buildBoardSvg(file)
  const clean = sanitizeSvgMarkup(svg)
  const win = window.open("", "_blank", "noopener,noreferrer")
  if (!win) return
  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(file.name)} — PDF</title>
  <style>
    @page { margin: 10mm; size: auto; }
    body { margin: 0; background: #fff; }
    .sheet { display: grid; place-items: center; min-height: 100vh; }
    @media print { .hint { display: none; } }
    .hint { font: 12px sans-serif; color: #666; text-align: center; padding: 8px; }
  </style>
</head>
<body>
  <p class="hint">Use Print → Save as PDF</p>
  <div class="sheet">${clean.replace(
    `width="${width}" height="${height}"`,
    `width="${width}" height="${height}" style="width:min(100%,${width}px)"`,
  )}</div>
  <script>window.onload=()=>{window.focus();window.print()}</script>
</body>
</html>`)
  win.document.close()
}

export async function exportBatchFormats(file: DesignFile) {
  exportFileSvg(file)
  await exportFilePng(file)
  const json = JSON.stringify(
    {
      name: file.name,
      updatedAt: file.updatedAt,
      tokens: file.tokens ?? [],
      prototypeLinks: file.prototypeLinks ?? [],
      shapes: file.shapes,
    },
    null,
    2,
  )
  downloadBlob(
    new Blob([json], { type: "application/json" }),
    `${slug(file.name)}.lunacy.json`,
  )
}
