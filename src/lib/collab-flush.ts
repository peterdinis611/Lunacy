/**
 * Client flush: diff → Go compact/apply → ready for Convex mergeShapes.
 */

import { COLLAB, shouldSnapshot } from "@/lib/collab"
import { compactCollabOps } from "@/lib/collab-api"
import {
  diffToOps,
  nextClock,
  type ShapeOp,
} from "@/lib/crdt/shape-ops"

export type FlushInput = {
  baseShapes: Array<{ id: string } & Record<string, unknown>>
  localShapes: Array<{ id: string } & Record<string, unknown>>
  actor: string
  clock: number
  opsSinceSnapshot: number
  lastOpAt: number
  now?: number
}

export type FlushResult = {
  ops: ShapeOp[]
  mergedOps: ShapeOp[]
  shapes: Array<{ id: string } & Record<string, unknown>>
  clock: number
  shouldSnapshot: boolean
  opsSinceSnapshot: number
  engine: "go" | "local"
}

/** Diff + Go compact (falls back to local compact if Go is down). */
export async function prepareCollabFlush(
  input: FlushInput,
): Promise<FlushResult> {
  const now = input.now ?? Date.now()
  const idleMs =
    input.lastOpAt > 0 ? Math.max(0, now - input.lastOpAt) : 0
  const rawOps = diffToOps(
    input.baseShapes,
    input.localShapes,
    input.actor,
    input.clock,
  )

  if (rawOps.length === 0) {
    return {
      ops: [],
      mergedOps: [],
      shapes: input.localShapes,
      clock: input.clock,
      shouldSnapshot: false,
      opsSinceSnapshot: input.opsSinceSnapshot,
      engine: "local",
    }
  }

  const nextOpsSince = input.opsSinceSnapshot + rawOps.length

  try {
    const go = await compactCollabOps({
      ops: rawOps,
      shapes: input.baseShapes,
      opsSinceSnapshot: nextOpsSince,
      idleMs,
    })
    const shapes = (go.shapes ?? input.localShapes) as Array<
      { id: string } & Record<string, unknown>
    >
    return {
      ops: go.ops,
      mergedOps: go.mergedOps,
      shapes,
      clock: go.clock,
      shouldSnapshot: go.shouldSnapshot,
      opsSinceSnapshot: nextOpsSince,
      engine: "go",
    }
  } catch {
    // Offline / Go down — still emit local ops for Convex applyOps.
    const clock = nextClock(rawOps)
    return {
      ops: rawOps,
      mergedOps: rawOps,
      shapes: input.localShapes,
      clock,
      shouldSnapshot: shouldSnapshot({
        opsSinceSnapshot: nextOpsSince,
        idleMs,
        everyOps: COLLAB.snapshotEveryOps,
        idleThresholdMs: COLLAB.snapshotIdleMs,
      }),
      opsSinceSnapshot: nextOpsSince,
      engine: "local",
    }
  }
}
