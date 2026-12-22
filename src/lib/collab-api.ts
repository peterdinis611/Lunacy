/**
 * Go compute bridge for collaboration.
 * Convex = realtime SoT (presence, locks, comments, durable file).
 * Go `/api/collab/ops` = compact / merge / apply / snapshot hint.
 */

import type { ShapeOp } from "@/lib/crdt/shape-ops"

export type CollabOpsResult = {
  ok: boolean
  ops: ShapeOp[]
  mergedOps: ShapeOp[]
  shapes?: Array<Record<string, unknown> & { id?: string }>
  clock: number
  shouldSnapshot: boolean
  engine: "go"
}

export async function compactCollabOps(input: {
  ops: ShapeOp[]
  baseOps?: ShapeOp[]
  shapes?: unknown
  opsSinceSnapshot?: number
  idleMs?: number
}): Promise<CollabOpsResult> {
  const res = await fetch("/api/collab/ops", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ops: input.ops,
      baseOps: input.baseOps ?? [],
      shapes: input.shapes,
      opsSinceSnapshot: input.opsSinceSnapshot ?? 0,
      idleMs: input.idleMs ?? 0,
    }),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`collab ops failed: ${res.status} ${text}`)
  }
  return (await res.json()) as CollabOpsResult
}
