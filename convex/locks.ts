import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

const LOCK_TTL_MS = 15_000

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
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
    guestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const authId = await getAuthUserId(ctx)
    const userId = authId ?? args.guestId ?? `guest-${Date.now()}`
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
    guestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const authId = await getAuthUserId(ctx)
    const userId = authId ?? args.guestId
    if (!userId) return null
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
    guestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const authId = await getAuthUserId(ctx)
    const userId = authId ?? args.guestId
    if (!userId) return null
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

/** Merge remote shapes with local by id — local wins for locked shapes. */
export const mergeShapes = mutation({
  args: {
    fileId: v.id("files"),
    localShapes: v.any(),
    lockedShapeIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) throw new Error("Not authenticated")
    const file = await ctx.db.get(args.fileId)
    if (!file) throw new Error("File not found")

    const remote = Array.isArray(file.shapes) ? file.shapes : []
    const local = Array.isArray(args.localShapes) ? args.localShapes : []
    const locked = new Set(args.lockedShapeIds)
    const byId = new Map<string, Record<string, unknown>>()

    for (const s of remote) {
      if (s && typeof s === "object" && "id" in s) {
        byId.set(String((s as { id: string }).id), s as Record<string, unknown>)
      }
    }
    for (const s of local) {
      if (s && typeof s === "object" && "id" in s) {
        const id = String((s as { id: string }).id)
        if (locked.has(id) || !byId.has(id)) {
          byId.set(id, s as Record<string, unknown>)
        }
      }
    }

    const merged = [...byId.values()]
    await ctx.db.patch(args.fileId, {
      shapes: merged,
      updatedAt: Date.now(),
    })
    return { shapes: merged, updatedAt: Date.now() }
  },
})
