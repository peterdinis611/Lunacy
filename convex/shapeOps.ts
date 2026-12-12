/**
 * Shape-level ops for collaborative merge (Convex-safe copy).
 * Keep in sync with src/lib/crdt/shape-ops.ts — unit tests cover the src module.
 */

export type ShapeOp =
  | {
      type: "upsert"
      shapeId: string
      patch: Record<string, unknown>
      clock: number
      actor: string
    }
  | {
      type: "delete"
      shapeId: string
      clock: number
      actor: string
    }
  | {
      type: "reorder"
      shapeId: string
      index: number
      clock: number
      actor: string
    }

function opKey(op: ShapeOp) {
  return `${op.shapeId}:${op.type}`
}

export function compareOps(a: ShapeOp, b: ShapeOp): number {
  if (a.clock !== b.clock) return a.clock - b.clock
  return a.actor < b.actor ? -1 : a.actor > b.actor ? 1 : 0
}

export function compactOps(ops: ShapeOp[]): ShapeOp[] {
  const best = new Map<string, ShapeOp>()
  for (const op of ops) {
    const key = opKey(op)
    const prev = best.get(key)
    if (!prev || compareOps(op, prev) >= 0) best.set(key, op)
  }
  return [...best.values()].sort(compareOps)
}

type ShapeRow = Record<string, unknown> & { id: string }

export function applyOps(remoteShapes: unknown, ops: ShapeOp[]): ShapeRow[] {
  const list: ShapeRow[] = Array.isArray(remoteShapes)
    ? remoteShapes
        .filter((s) => s && typeof s === "object" && "id" in s)
        .map((s) => ({ ...(s as ShapeRow) }))
    : []
  const byId = new Map(list.map((s) => [String(s.id), s]))
  const deleted = new Set<string>()
  const orderHints = new Map<string, number>()

  for (const op of compactOps(ops)) {
    if (op.type === "delete") {
      deleted.add(op.shapeId)
      byId.delete(op.shapeId)
      continue
    }
    if (op.type === "upsert") {
      deleted.delete(op.shapeId)
      const prev = byId.get(op.shapeId) ?? { id: op.shapeId }
      byId.set(op.shapeId, { ...prev, ...op.patch, id: op.shapeId })
      continue
    }
    if (op.type === "reorder") {
      orderHints.set(op.shapeId, op.index)
    }
  }

  let merged = [...byId.values()].filter((s) => !deleted.has(String(s.id)))
  if (orderHints.size) {
    merged = merged
      .map((s, i) => ({
        s,
        i: orderHints.has(String(s.id)) ? orderHints.get(String(s.id))! : i,
      }))
      .sort((a, b) => a.i - b.i)
      .map((x) => x.s)
  }
  return merged
}
