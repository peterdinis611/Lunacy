import type { DesignFile } from "./types"
import { buildBoardSvg, exportFileJson, exportFilePng, exportFileSvg } from "./export-board"
import { selectionToCss, selectionToTailwind } from "./export-pipeline"

function downloadText(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "pack"
}

/** Clean export pack: SVG + PNG + JSON + CSS + Tailwind as separate downloads. */
export async function downloadExportPack(file: DesignFile) {
  const base = slug(file.name)
  exportFileSvg(file)
  await exportFilePng(file)
  exportFileJson(file)
  const { svg } = buildBoardSvg(file)
  downloadText(`${base}.raw.svg`, svg, "image/svg+xml")
  const shapes = file.shapes.filter((s) => s.type !== "frame")
  downloadText(
    `${base}.css`,
    selectionToCss(shapes, file.tokens),
    "text/css",
  )
  downloadText(
    `${base}.tailwind.html`,
    selectionToTailwind(shapes, file.tokens),
    "text/html",
  )
  downloadText(
    `${base}.readme.txt`,
    [
      `Lunacy export pack — ${file.name}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      "Includes: SVG, PNG, JSON, CSS, Tailwind HTML",
      "Use CSS/Tailwind as starting points for implementation.",
    ].join("\n"),
    "text/plain",
  )
}
