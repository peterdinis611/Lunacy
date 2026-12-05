import type { Shape } from "./types"
import { defaultLayout } from "./auto-layout"
import { applyAutoLayoutToChildren } from "./auto-layout"

const LOREM =
  "Design is how it works. Clarity beats decoration when every pixel must earn its place."

export function aiRenameLayers(shapes: Shape[]): Shape[] {
  const counts: Record<string, number> = {}
  return shapes.map((s) => {
    if (s.type === "frame") return s
    const base =
      s.type === "text"
        ? "Label"
        : s.type === "image"
          ? "Image"
          : s.componentId
            ? "Component"
            : s.instanceOf
              ? "Instance"
              : s.type.charAt(0).toUpperCase() + s.type.slice(1)
    counts[base] = (counts[base] ?? 0) + 1
    const name = `${base} ${counts[base]}`
    return { ...s, name }
  })
}

export function aiFillCopy(shapes: Shape[], selectedIds: string[]): Shape[] {
  return shapes.map((s) => {
    if (!selectedIds.includes(s.id) || s.type !== "text") return s
    return { ...s, text: LOREM }
  })
}

export function aiAutoLayoutSelection(
  shapes: Shape[],
  frameId: string,
): Shape[] {
  const frame = shapes.find((s) => s.id === frameId)
  if (!frame) return shapes
  const withLayout = shapes.map((s) =>
    s.id === frameId
      ? { ...s, layout: { ...defaultLayout("vertical"), gap: 16, padding: 24 } }
      : s,
  )
  const parent = withLayout.find((s) => s.id === frameId)!
  return applyAutoLayoutToChildren(parent, withLayout)
}

export function aiSuggestFromPrompt(prompt: string): Partial<Shape>[] {
  const p = prompt.toLowerCase()
  if (p.includes("card")) {
    return [
      { type: "rect", name: "Card", w: 280, h: 180, fill: "#1a1a20", radius: 16 },
      {
        type: "text",
        name: "Title",
        text: "Card title",
        y: 24,
        x: 24,
        w: 232,
        h: 32,
        fill: "#f4f4f7",
        fontSize: 20,
      },
    ]
  }
  if (p.includes("button")) {
    return [
      {
        type: "rect",
        name: "Button",
        w: 140,
        h: 44,
        fill: "#ff3270",
        radius: 12,
      },
      {
        type: "text",
        name: "Button label",
        text: "Continue",
        w: 140,
        h: 44,
        fill: "#121216",
        fontSize: 14,
        fontWeight: 700,
        textAlign: "center",
      },
    ]
  }
  return [
    {
      type: "rect",
      name: "Block",
      w: 200,
      h: 120,
      fill: "#31efb8",
      radius: 12,
    },
  ]
}
