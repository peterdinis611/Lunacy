import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { canEdit, canView, fileAccess, requireUser } from "./access"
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
        updatedAt: r.updatedAt,
      }))
  },
})

export const claim = mutation({
  args: {
    fileId: v.id("files"),
    shapeId: v.string(),
    userName: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { role } = await fileAccess(ctx, args.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")

    const existing = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file_shape", (q) =>
        q.eq("fileId", args.fileId).eq("shapeId", args.shapeId),
      )
      .unique()
    const now = Date.now()
    if (existing) {
      const stale = now - existing.updatedAt > LOCK_TTL_MS
      if (!stale && existing.userId !== userId) {
        return {
          ok: false as const,
          holder: existing.userName,
          userId: existing.userId,
        }
      }
      await ctx.db.patch(existing._id, {
        userId,
        userName: args.userName,
        updatedAt: now,
      })
      return { ok: true as const, userId }
    }
    await ctx.db.insert("shapeLocks", {
      fileId: args.fileId,
      shapeId: args.shapeId,
      userId,
      userName: args.userName,
      updatedAt: now,
    })
    return { ok: true as const, userId }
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
 * Merge remote shapes with local — server locks win as authority.
 * Client may hint lockedShapeIds; only locks held by the caller in DB apply.
 * Optional ops path applies CRDT shape-ops on top of LWW merge.
 */
export const mergeShapes = mutation({
  args: {
    fileId: v.id("files"),
    localShapes: v.any(),
    lockedShapeIds: v.optional(v.array(v.string())),
    ops: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")

    const cutoff = Date.now() - LOCK_TTL_MS
    const lockRows = await ctx.db
      .query("shapeLocks")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const myLocks = new Set(
      lockRows
        .filter((r) => r.userId === userId && r.updatedAt >= cutoff)
        .map((r) => r.shapeId),
    )
    // Never trust client-only lock claims — intersect with DB locks for this user.
    const clientHint = new Set(args.lockedShapeIds ?? [])
    const locked = new Set(
      [...myLocks].filter((id) => clientHint.size === 0 || clientHint.has(id)),
    )
    // If the client sent no hint, use all of the caller's live locks.
    if (clientHint.size === 0) {
      for (const id of myLocks) locked.add(id)
    }

    const remote = Array.isArray(file.shapes) ? file.shapes : []
    const local = Array.isArray(args.localShapes) ? args.localShapes : []
    const byId = new Map<string, Record<string, unknown>>()

    for (const s of remote) {
      if (s && typeof s === "object" && "id" in s) {
        byId.set(String((s as { id: string }).id), s as Record<string, unknown>)
      }
    }
    for (const s of local) {
      if (s && typeof s === "object" && "id" in s) {
        const id = String((s as { id: string }).id)
        // Local wins only for shapes this user actually holds a lock on,
        // or brand-new shapes not yet on the server.
        if (locked.has(id) || !byId.has(id)) {
          byId.set(id, s as Record<string, unknown>)
        }
      }
    }

    let merged = [...byId.values()]

    if (Array.isArray(args.ops) && args.ops.length > 0) {
      merged = applyOps(merged, args.ops as ShapeOp[])
    }

    const updatedAt = Date.now()
    await ctx.db.patch(args.fileId, {
      shapes: merged,
      updatedAt,
    })
    return { shapes: merged, updatedAt }
  },
})
