import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { assertLiveFile, canEdit, canView, fileAccess, requireUser } from "./access"
import { displayNameFor } from "./identity"
import { assertFilePayload } from "./limits"
import { applyOps, type ShapeOp } from "./shapeOps"
import { mutation, query } from "./_generated/server"

const LOCK_TTL_MS = 15_000

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    try {
      const { role } = await fileAccess(ctx, args.fileId, userId)
      if (!canView(role)) return []
    } catch {
      return []
    }
    const rows = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const cutoff = Date.now() - LOCK_TTL_MS
    return rows
      .filter((r) => r.updatedAt >= cutoff)
      .map((r) => ({
        shapeId: r.shapeId,
        userId: r.userId,
        userName: r.userName,
        /** Soft locks: advisory only — never blocks remote edits. */
        mode: "soft" as const,
        updatedAt: r.updatedAt,
      }))
  },
})

/**
 * Soft claim: always takes the lock (steal). Returns `contested` when
 * another live holder was displaced so the client can show a warn overlay.
 */
export const claim = mutation({
  args: {
    fileId: v.id("files"),
    shapeId: v.string(),
    userName: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")
    assertLiveFile(file)
    const userName = await displayNameFor(ctx, userId)

    const existing = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file_shape", (q) =>
        q.eq("fileId", args.fileId).eq("shapeId", args.shapeId),
      )
      .unique()
    const now = Date.now()
    if (existing) {
      const stale = now - existing.updatedAt > LOCK_TTL_MS
      const contested =
        !stale && existing.userId !== userId
          ? { holder: existing.userName, userId: existing.userId }
          : null
      await ctx.db.patch(existing._id, {
        userId,
        userName,
        updatedAt: now,
      })
      return { ok: true as const, userId, contested, mode: "soft" as const }
    }
    await ctx.db.insert("shapeLocks", {
      fileId: args.fileId,
      shapeId: args.shapeId,
      userId,
      userName,
      updatedAt: now,
    })
    return { ok: true as const, userId, contested: null, mode: "soft" as const }
  },
})

export const heartbeat = mutation({
  args: {
    fileId: v.id("files"),
    shapeId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const existing = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file_shape", (q) =>
        q.eq("fileId", args.fileId).eq("shapeId", args.shapeId),
      )
      .unique()
    if (!existing || existing.userId !== userId) return null
    await ctx.db.patch(existing._id, { updatedAt: Date.now() })
    return null
  },
})

export const release = mutation({
  args: {
    fileId: v.id("files"),
    shapeId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const rows = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    for (const row of rows) {
      if (row.userId !== userId) continue
      if (args.shapeId && row.shapeId !== args.shapeId) continue
      await ctx.db.delete(row._id)
    }
    return null
  },
})

/**
 * Soft merge: last-writer (local batch) wins for all shapes.
 * Locks are advisory for UI overlays only — they do not block remote edits.
 * Optional ops path applies shape-level CRDT ops (from Go compact) on remote.
 * Optional metadata fields keep name/tokens/pages in the same flush.
 */
export const mergeShapes = mutation({
  args: {
    fileId: v.id("files"),
    localShapes: v.any(),
    lockedShapeIds: v.optional(v.array(v.string())),
    ops: v.optional(v.any()),
    name: v.optional(v.string()),
    tokens: v.optional(v.any()),
    prototypeLinks: v.optional(v.any()),
    pages: v.optional(v.any()),
    activePageId: v.optional(v.string()),
    activeBoardId: v.optional(v.string()),
    tokenMode: v.optional(v.union(v.literal("light"), v.literal("dark"))),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")
    assertLiveFile(file)
    assertFilePayload({
      shapes: args.localShapes,
      tokens: args.tokens,
      pages: args.pages,
      prototypeLinks: args.prototypeLinks,
      ops: args.ops,
      name: args.name,
    })

    const remote = Array.isArray(file.shapes) ? file.shapes : []
    const local = Array.isArray(args.localShapes) ? args.localShapes : []
    let merged: Record<string, unknown>[]

    if (Array.isArray(args.ops) && args.ops.length > 0) {
      // Op path: apply compacted ops onto remote (Go already compacted client-side).
      merged = applyOps(remote, args.ops as ShapeOp[])
    } else {
      const byId = new Map<string, Record<string, unknown>>()
      for (const s of remote) {
        if (s && typeof s === "object" && "id" in s) {
          byId.set(
            String((s as { id: string }).id),
            s as Record<string, unknown>,
          )
        }
      }
      // Soft LWW: local overlays remote when no ops.
      for (const s of local) {
        if (s && typeof s === "object" && "id" in s) {
          byId.set(
            String((s as { id: string }).id),
            s as Record<string, unknown>,
          )
        }
      }
      merged = [...byId.values()]
    }

    assertFilePayload({ shapes: merged })
    const updatedAt = Date.now()
    const patch: Record<string, unknown> = {
      shapes: merged,
      updatedAt,
    }
    if (args.name !== undefined) {
      patch.name = args.name.trim() || file.name
    }
    if (args.tokens !== undefined) patch.tokens = args.tokens
    if (args.prototypeLinks !== undefined) {
      patch.prototypeLinks = args.prototypeLinks
    }
    if (args.pages !== undefined) patch.pages = args.pages
    if (args.activePageId !== undefined) patch.activePageId = args.activePageId
    if (args.activeBoardId !== undefined) {
      patch.activeBoardId = args.activeBoardId
    }
    if (args.tokenMode !== undefined) patch.tokenMode = args.tokenMode
    await ctx.db.patch(args.fileId, patch)
    return { shapes: merged, updatedAt }
  },
})
