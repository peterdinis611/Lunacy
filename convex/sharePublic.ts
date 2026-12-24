type ShapeLike = {
  id?: unknown
  visible?: unknown
  parentId?: unknown
  isMask?: unknown
  maskId?: unknown
}

type LinkLike = {
  fromShapeId?: unknown
  toShapeId?: unknown
}

function asShape(value: unknown): ShapeLike | null {
  if (!value || typeof value !== "object") return null
  return value as ShapeLike
}

function shapeId(shape: ShapeLike): string | null {
  return typeof shape.id === "string" && shape.id ? shape.id : null
}

/** Hide a layer and anything nested under a hidden parent. */
export function hiddenShapeIds(shapes: unknown): Set<string> {
  const hidden = new Set<string>()
  if (!Array.isArray(shapes)) return hidden

  const rows = shapes.map(asShape).filter((row): row is ShapeLike => row !== null)
  for (const shape of rows) {
    const id = shapeId(shape)
    if (id && shape.visible === false) hidden.add(id)
  }

  let changed = true
  while (changed) {
    changed = false
    for (const shape of rows) {
      const id = shapeId(shape)
      const parentId =
        typeof shape.parentId === "string" ? shape.parentId : null
      if (id && parentId && hidden.has(parentId) && !hidden.has(id)) {
        hidden.add(id)
        changed = true
      }
    }
  }

  const maskIdsNeeded = new Set<string>()
  for (const shape of rows) {
    const id = shapeId(shape)
    if (!id || hidden.has(id)) continue
    if (typeof shape.maskId === "string" && shape.maskId) {
      maskIdsNeeded.add(shape.maskId)
    }
  }
  for (const id of maskIdsNeeded) hidden.delete(id)

  return hidden
}

export function publicShareShapes(shapes: unknown): unknown[] {
  if (!Array.isArray(shapes)) return []
  const hidden = hiddenShapeIds(shapes)
  return shapes.filter((value) => {
    const shape = asShape(value)
    const id = shape ? shapeId(shape) : null
    return Boolean(id) && !hidden.has(id!)
  })
}

export function publicShareLinks(links: unknown, visibleIds: Set<string>) {
  if (!Array.isArray(links)) return []
  return links.filter((value) => {
    if (!value || typeof value !== "object") return false
    const link = value as LinkLike
    return (
      typeof link.fromShapeId === "string" &&
      typeof link.toShapeId === "string" &&
      visibleIds.has(link.fromShapeId) &&
      visibleIds.has(link.toShapeId)
    )
  })
}

export function visibleShareIds(shapes: unknown): Set<string> {
  const ids = new Set<string>()
  for (const value of publicShareShapes(shapes)) {
    const shape = asShape(value)
    const id = shape ? shapeId(shape) : null
    if (id) ids.add(id)
  }
  return ids
}
