import type { Shape } from "./types"

export type Rect = { x: number; y: number; w: number; h: number }

export type SceneNode = {
  shape: Shape
  /** Absolute world bounds (including nested parent offsets when parentId is set). */
  bounds: Rect
  children: SceneNode[]
}

function intersects(a: Rect, b: Rect, pad = 0) {
  return !(
    a.x + a.w + pad < b.x ||
    b.x + b.w + pad < a.x ||
    a.y + a.h + pad < b.y ||
    b.y + b.h + pad < a.y
  )
}

/** World AABB for a shape (rotation approximated by axis-aligned box). */
export function shapeBounds(shape: Shape): Rect {
  if (!shape.rotation) {
    return { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
  }
  const cx = shape.x + shape.w / 2
  const cy = shape.y + shape.h / 2
  const rad = (shape.rotation * Math.PI) / 180
  const cos = Math.abs(Math.cos(rad))
  const sin = Math.abs(Math.sin(rad))
  const w = shape.w * cos + shape.h * sin
  const h = shape.w * sin + shape.h * cos
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/**
 * Build a parent/child scene graph from flat shapes.
 * Frames without parentId are roots; children use parentId (or legacy groupId).
 */
export function buildSceneGraph(shapes: Shape[]): SceneNode[] {
  const byId = new Map<string, SceneNode>()
  for (const shape of shapes) {
    byId.set(shape.id, {
      shape,
      bounds: shapeBounds(shape),
      children: [],
    })
  }

  const roots: SceneNode[] = []
  for (const node of byId.values()) {
    const parentKey = node.shape.parentId ?? node.shape.groupId
    if (parentKey && byId.has(parentKey) && parentKey !== node.shape.id) {
      byId.get(parentKey)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

/** Flatten scene graph depth-first (paint order: parents before children). */
export function flattenScene(roots: SceneNode[]): SceneNode[] {
  const out: SceneNode[] = []
  const walk = (nodes: SceneNode[]) => {
    for (const n of nodes) {
      out.push(n)
      if (n.children.length) walk(n.children)
    }
  }
  walk(roots)
  return out
}

/**
 * Cull shapes outside the camera viewport (in world coords).
 * Always keeps selected shapes and active board frames.
 */
export function cullShapes(
  shapes: Shape[],
  viewport: Rect,
  opts?: {
    pad?: number
    keepIds?: Iterable<string>
  },
): Shape[] {
  const pad = opts?.pad ?? 64
  const keep = new Set(opts?.keepIds ?? [])
  return shapes.filter((shape) => {
    if (keep.has(shape.id)) return true
    if (shape.visible === false) return false
    return intersects(shapeBounds(shape), viewport, pad)
  })
}

/** Camera world viewport from pan/zoom and DOM size. */
export function cameraWorldRect(
  panX: number,
  panY: number,
  zoom: number,
  cssW: number,
  cssH: number,
): Rect {
  const z = zoom || 1
  return {
    x: -panX / z,
    y: -panY / z,
    w: cssW / z,
    h: cssH / z,
  }
}
