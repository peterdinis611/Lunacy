import type { AutoLayout, Shape } from "./types"

function clampSize(value: number, min?: number, max?: number) {
  let next = Math.max(8, value)
  if (min != null) next = Math.max(min, next)
  if (max != null) next = Math.min(max, next)
  return next
}

function childrenOf(parent: Shape, shapes: Shape[]): Shape[] {
  const nested = shapes.filter((s) => s.parentId === parent.id)
  if (nested.length > 0) return nested
  return shapes.filter(
    (s) =>
      s.id !== parent.id &&
      s.x >= parent.x &&
      s.y >= parent.y &&
      s.x + s.w <= parent.x + parent.w + 1 &&
      s.y + s.h <= parent.y + parent.h + 1,
  )
}

function isLocal(child: Shape, parent: Shape) {
  return child.parentId === parent.id
}

function toLocal(child: Shape, parent: Shape) {
  if (isLocal(child, parent)) return { x: child.x, y: child.y }
  return { x: child.x - parent.x, y: child.y - parent.y }
}

function fromLocal(
  parent: Shape,
  child: Shape,
  local: { x: number; y: number; w: number; h: number },
) {
  if (isLocal(child, parent)) return local
  return {
    x: parent.x + local.x,
    y: parent.y + local.y,
    w: local.w,
    h: local.h,
  }
}

function depthOf(shape: Shape, byId: Map<string, Shape>) {
  let depth = 0
  let cur: string | undefined = shape.parentId
  const seen = new Set<string>()
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    depth += 1
    cur = byId.get(cur)?.parentId
  }
  return depth
}

/** Recompute child positions inside a frame that has auto-layout. */
export function applyAutoLayoutToChildren(
  parent: Shape,
  shapes: Shape[],
): Shape[] {
  const layout = parent.layout
  if (!layout || layout.mode === "none") return shapes

  const kids = childrenOf(parent, shapes)
  if (kids.length === 0) return shapes

  const ordered = [...kids].sort((a, b) => {
    const al = toLocal(a, parent)
    const bl = toLocal(b, parent)
    return layout.mode === "horizontal"
      ? al.x - bl.x || al.y - bl.y
      : al.y - bl.y || al.x - bl.x
  })

  const pad = layout.padding
  const gap = layout.gap
  const horizontal = layout.mode === "horizontal"
  const innerPrimary = (horizontal ? parent.w : parent.h) - pad * 2
  const innerCounter = (horizontal ? parent.h : parent.w) - pad * 2
  const updates = new Map<string, Partial<Shape>>()

  type Placed = { child: Shape; x: number; y: number; w: number; h: number }
  const placed: Placed[] = []

  let cursor = pad
  let lineCross = pad
  let lineMax = 0

  const measure = (child: Shape) => {
    let w = clampSize(child.w, child.sizeLimits?.minW, child.sizeLimits?.maxW)
    let h = clampSize(child.h, child.sizeLimits?.minH, child.sizeLimits?.maxH)
    if (child.layoutSizing?.w === "fill" && horizontal === false) {
      w = clampSize(innerCounter, child.sizeLimits?.minW, child.sizeLimits?.maxW)
    }
    if (child.layoutSizing?.h === "fill" && horizontal) {
      h = clampSize(innerCounter, child.sizeLimits?.minH, child.sizeLimits?.maxH)
    }
    if (layout.align === "stretch") {
      if (horizontal) h = clampSize(innerCounter, child.sizeLimits?.minH, child.sizeLimits?.maxH)
      else w = clampSize(innerCounter, child.sizeLimits?.minW, child.sizeLimits?.maxW)
    }
    return { w, h }
  }

  for (const child of ordered) {
    const size = measure(child)
    const primary = horizontal ? size.w : size.h
    const counter = horizontal ? size.h : size.w
    if (
      layout.wrap &&
      cursor > pad &&
      cursor + primary > pad + innerPrimary
    ) {
      cursor = pad
      lineCross += lineMax + gap
      lineMax = 0
    }

    let x: number
    let y: number
    if (horizontal) {
      x = cursor
      y = lineCross
      if (!layout.wrap) {
        if (layout.align === "center") y = pad + (innerCounter - size.h) / 2
        else if (layout.align === "end") y = pad + innerCounter - size.h
        else if (layout.align === "stretch") y = pad
      }
    } else {
      y = cursor
      x = lineCross
      if (!layout.wrap) {
        if (layout.align === "center") x = pad + (innerCounter - size.w) / 2
        else if (layout.align === "end") x = pad + innerCounter - size.w
        else if (layout.align === "stretch") x = pad
      }
    }

    placed.push({ child, x, y, w: size.w, h: size.h })
    cursor += primary + gap
    lineMax = Math.max(lineMax, counter)
  }

  const fills = placed.filter((p) =>
    horizontal ? p.child.layoutSizing?.w === "fill" : p.child.layoutSizing?.h === "fill",
  )
  if (fills.length > 0 && !layout.wrap) {
    const used = placed.reduce(
      (sum, p) => sum + (horizontal ? p.w : p.h),
      0,
    ) + gap * Math.max(0, placed.length - 1)
    const extra = innerPrimary - used
    if (extra > 0) {
      const share = extra / fills.length
      let shift = 0
      for (const item of placed) {
        if (horizontal) item.x += shift
        else item.y += shift
        const wantsFill = horizontal
          ? item.child.layoutSizing?.w === "fill"
          : item.child.layoutSizing?.h === "fill"
        if (wantsFill) {
          if (horizontal) {
            item.w = clampSize(
              item.w + share,
              item.child.sizeLimits?.minW,
              item.child.sizeLimits?.maxW,
            )
          } else {
            item.h = clampSize(
              item.h + share,
              item.child.sizeLimits?.minH,
              item.child.sizeLimits?.maxH,
            )
          }
          shift += share
        }
      }
    }
  }

  for (const item of placed) {
    updates.set(
      item.child.id,
      fromLocal(parent, item.child, {
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
      }),
    )
  }

  let nextParent = parent
  const hugPrimary = layout.primarySizing === "hug"
  const hugCounter = layout.counterSizing === "hug"
  if (hugPrimary || hugCounter) {
    const maxPrimary = Math.max(
      ...placed.map((p) => (horizontal ? p.x + p.w : p.y + p.h)),
      pad,
    )
    const maxCounter = Math.max(
      ...placed.map((p) => (horizontal ? p.y + p.h : p.x + p.w)),
      pad,
    )
    nextParent = {
      ...parent,
      w: hugPrimary && horizontal
        ? clampSize(maxPrimary + pad, parent.sizeLimits?.minW, parent.sizeLimits?.maxW)
        : hugCounter && !horizontal
          ? clampSize(maxCounter + pad, parent.sizeLimits?.minW, parent.sizeLimits?.maxW)
          : parent.w,
      h: hugPrimary && !horizontal
        ? clampSize(maxPrimary + pad, parent.sizeLimits?.minH, parent.sizeLimits?.maxH)
        : hugCounter && horizontal
          ? clampSize(maxCounter + pad, parent.sizeLimits?.minH, parent.sizeLimits?.maxH)
          : parent.h,
    }
    updates.set(parent.id, { w: nextParent.w, h: nextParent.h })
  }

  return shapes.map((s) => {
    const patch = updates.get(s.id)
    return patch ? { ...s, ...patch } : s
  })
}

export function reflowAutoLayouts(shapes: Shape[], frameId?: string): Shape[] {
  const byId = new Map(shapes.map((s) => [s.id, s]))
  const frames = shapes
    .filter(
      (s) =>
        s.layout &&
        s.layout.mode !== "none" &&
        (!frameId || s.id === frameId || s.parentId === frameId),
    )
    .sort((a, b) => depthOf(b, byId) - depthOf(a, byId))

  let next = shapes
  for (const frame of frames) {
    const current = next.find((s) => s.id === frame.id)
    if (!current) continue
    next = applyAutoLayoutToChildren(current, next)
  }
  return next
}

export function defaultLayout(
  mode: AutoLayout["mode"] = "vertical",
): AutoLayout {
  return {
    mode,
    gap: 12,
    padding: 16,
    align: "start",
    wrap: false,
    primarySizing: "fixed",
    counterSizing: "fixed",
  }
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
    const nested = s.parentId === frameId
    const inside =
      nested ||
      (s.x >= prev.x &&
        s.y >= prev.y &&
        s.x + s.w <= prev.x + prev.w + 1 &&
        s.y + s.h <= prev.y + prev.h + 1)
    if (!inside) return s

    let { x, y, w, h } = s
    const c = s.constraints
    if (c.left && c.right) w = Math.max(8, w + dw)
    else if (c.right && !c.left) x += nested ? 0 : dw
    else if (c.centerX) x += dw / 2

    if (c.top && c.bottom) h = Math.max(8, h + dh)
    else if (c.bottom && !c.top) y += nested ? 0 : dh
    else if (c.centerY) y += dh / 2

    if (nested && c.right && !c.left) x += dw
    if (nested && c.bottom && !c.top) y += dh

    return { ...s, x, y, w, h }
  })
}
