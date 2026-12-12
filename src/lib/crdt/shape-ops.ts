/**
 * Shape-level operation log for collaborative editing.
 * Full CRDT (Yjs/Automerge) can wrap these ops later; this layer gives
 * deterministic merge without shipping the entire file blob on every keystroke.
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

export type OpEnvelope = {
  fileId: string
  ops: ShapeOp[]
  baseClock: number
}

function opKey(op: ShapeOp) {
  return `${op.shapeId}:${op.type}`
}

/** Lamport-style compare: higher clock wins; tie-break by actor id. */
export function compareOps(a: ShapeOp, b: ShapeOp): number {
  if (a.clock !== b.clock) return a.clock - b.clock
  return a.actor < b.actor ? -1 : a.actor > b.actor ? 1 : 0
}

/**
 * Merge two op lists into a single causally compact log
 * (last write wins per shapeId+type).
 */
export function compactOps(ops: ShapeOp[]): ShapeOp[] {
  const best = new Map<string, ShapeOp>()
  for (const op of ops) {
    const key = opKey(op)
    const prev = best.get(key)
    if (!prev || compareOps(op, prev) >= 0) best.set(key, op)
  }
  return [...best.values()].sort(compareOps)
}

export function mergeOpLogs(a: ShapeOp[], b: ShapeOp[]): ShapeOp[] {
  return compactOps([...a, ...b])
}

type ShapeRow = Record<string, unknown> & { id: string }

/**
 * Apply compacted ops onto a remote shape array.
 * Deletes remove ids; upserts patch or insert; reorder moves within the list.
 */
export function applyOps(
  remoteShapes: unknown,
  ops: ShapeOp[],
): ShapeRow[] {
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
      const next = { ...prev, ...op.patch, id: op.shapeId }
      byId.set(op.shapeId, next)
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

/** Diff local vs base into upsert/delete ops (client-side). */
export function diffToOps(
  base: Array<{ id: string } & Record<string, unknown>>,
  local: Array<{ id: string } & Record<string, unknown>>,
  actor: string,
  clock: number,
): ShapeOp[] {
  const baseMap = new Map(base.map((s) => [s.id, s]))
  const localMap = new Map(local.map((s) => [s.id, s]))
  const ops: ShapeOp[] = []
  let c = clock

  for (const [id, shape] of localMap) {
    const prev = baseMap.get(id)
    if (!prev) {
      ops.push({ type: "upsert", shapeId: id, patch: { ...shape }, clock: ++c, actor })
      continue
    }
    const patch: Record<string, unknown> = {}
    let changed = false
    for (const key of new Set([...Object.keys(prev), ...Object.keys(shape)])) {
      if (key === "id") continue
      if (JSON.stringify(prev[key]) !== JSON.stringify(shape[key])) {
        patch[key] = shape[key]
        changed = true
      }
    }
    if (changed) {
      ops.push({ type: "upsert", shapeId: id, patch, clock: ++c, actor })
    }
  }
  for (const id of baseMap.keys()) {
    if (!localMap.has(id)) {
      ops.push({ type: "delete", shapeId: id, clock: ++c, actor })
    }
  }
  return ops
}

export function nextClock(ops: ShapeOp[]): number {
  let max = 0
  for (const op of ops) if (op.clock > max) max = op.clock
  return max
}
