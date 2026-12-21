/**
 * Collaboration policy — locked product decisions (2026-12-13).
 *
 * Sync granularity: shape-level ops now; field-level later.
 * Locks: soft + overlay (warn, do not hard-block remote edits).
 * Text: temporary lock while editingTextId is set; CRDT text later.
 * Concurrent editors: soft limit MAX_EDITORS per file.
 * Snapshot cadence (op pipeline): SNAPSHOT_EVERY_OPS or SNAPSHOT_IDLE_MS.
 *
 * Hybrid stack (Go + Convex):
 * - Convex: auth, presence, soft locks, comments, durable file state, reactive UI
 * - Go `/api/collab/ops`: CPU path — compact / merge / apply ops, snapshot hints
 * Client flow: edit → Go compact/apply → Convex mutation persists + fans out
 */

export const COLLAB = {
  /** Shape-level ops (not field-level yet). */
  syncGranularity: "shape" as const,
  /** Soft locks + visual overlay; remote can still force-edit. */
  lockMode: "soft" as const,
  /** Claim lock for the duration of inline text edit. */
  textEditLock: true,
  /** Soft cap on concurrent editor presence slots. */
  maxEditors: 10,
  /** Future op-log snapshot cadence. */
  snapshotEveryOps: 50,
  snapshotIdleMs: 10_000,
  /** Presence TTL — peers older than this are dropped from list. */
  presenceTtlMs: 20_000,
  /** Lock TTL — stale claims expire. */
  lockTtlMs: 15_000,
} as const

export type CollabPeer = {
  userId: string
  name: string
  color: string
  x: number
  y: number
  selectedIds?: string[]
  activePageId?: string
  activeBoardId?: string
  editingTextId?: string | null
  slot?: "editor" | "spectator"
  updatedAt: number
}

/** True when the op log should flush a snapshot (count OR idle). */
export function shouldSnapshot(opts: {
  opsSinceSnapshot: number
  idleMs: number
  everyOps?: number
  idleThresholdMs?: number
}) {
  const every = opts.everyOps ?? COLLAB.snapshotEveryOps
  const idle = opts.idleThresholdMs ?? COLLAB.snapshotIdleMs
  return opts.opsSinceSnapshot >= every || opts.idleMs >= idle
}

/** Camera pan so a world point sits in the viewport center. */
export function panToWorld(opts: {
  x: number
  y: number
  zoom: number
  viewportW: number
  viewportH: number
}) {
  return {
    panX: Math.round(opts.viewportW / 2 - opts.x * opts.zoom),
    panY: Math.round(opts.viewportH / 2 - opts.y * opts.zoom),
  }
}
