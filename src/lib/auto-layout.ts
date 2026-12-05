import type { AutoLayout, Shape } from "./types"

/** Recompute child positions inside a frame that has auto-layout. */
export function applyAutoLayoutToChildren(
  parent: Shape,
  shapes: Shape[],
): Shape[] {
  const layout = parent.layout
  if (!layout || layout.mode === "none") return shapes

  const children = shapes.filter(
    (s) =>
      s.id !== parent.id &&
      s.type !== "frame" &&
      s.x >= parent.x &&
      s.y >= parent.y &&
      s.x + s.w <= parent.x + parent.w + 1 &&
      s.y + s.h <= parent.y + parent.h + 1,
  )
  if (children.length === 0) return shapes

  const ordered = [...children].sort((a, b) =>
    layout.mode === "horizontal"
      ? a.x - b.x || a.y - b.y
      : a.y - b.y || a.x - b.x,
  )

  const pad = layout.padding
  let cursor = layout.mode === "horizontal" ? parent.x + pad : parent.y + pad
  const updates = new Map<string, Partial<Shape>>()

  for (const child of ordered) {
    if (layout.mode === "horizontal") {
      let y = parent.y + pad
      let h = child.h
      if (layout.align === "center") y = parent.y + (parent.h - child.h) / 2
      else if (layout.align === "end") y = parent.y + parent.h - pad - child.h
      else if (layout.align === "stretch") {
        y = parent.y + pad
        h = Math.max(8, parent.h - pad * 2)
      }
      updates.set(child.id, { x: cursor, y, h })
      cursor += child.w + layout.gap
    } else {
      let x = parent.x + pad
      let w = child.w
      if (layout.align === "center") x = parent.x + (parent.w - child.w) / 2
      else if (layout.align === "end") x = parent.x + parent.w - pad - child.w
      else if (layout.align === "stretch") {
        x = parent.x + pad
        w = Math.max(8, parent.w - pad * 2)
      }
      updates.set(child.id, { x, y: cursor, w })
      cursor += child.h + layout.gap
    }
  }

  return shapes.map((s) => {
    const patch = updates.get(s.id)
    return patch ? { ...s, ...patch } : s
  })
}

export function defaultLayout(
  mode: AutoLayout["mode"] = "vertical",
): AutoLayout {
  return { mode, gap: 12, padding: 16, align: "start" }
}

/** Apply pin constraints when parent frame is resized. */
export function applyConstraintsOnResize(
  shapes: Shape[],
  frameId: string,
  prev: { x: number; y: number; w: number; h: number },
  next: { x: number; y: number; w: number; h: number },
): Shape[] {
  const dw = next.w - prev.w
  const dh = next.h - prev.h
  if (dw === 0 && dh === 0) return shapes

  return shapes.map((s) => {
    if (s.id === frameId || !s.constraints) return s
    const inside =
      s.x >= prev.x &&
      s.y >= prev.y &&
      s.x + s.w <= prev.x + prev.w + 1 &&
      s.y + s.h <= prev.y + prev.h + 1
    if (!inside) return s

    let { x, y, w, h } = s
    const c = s.constraints
    if (c.left && c.right) w = Math.max(8, w + dw)
    else if (c.right && !c.left) x += dw
    else if (c.centerX) x += dw / 2

    if (c.top && c.bottom) h = Math.max(8, h + dh)
    else if (c.bottom && !c.top) y += dh
    else if (c.centerY) y += dh / 2

    return { ...s, x, y, w, h }
  })
}
