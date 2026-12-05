import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(40)
    return rows.map((r) => ({
      id: r._id,
      kind: r.kind,
      body: r.body,
      fromName: r.fromName,
      fileId: r.fileId,
      readAt: r.readAt,
      createdAt: r.createdAt,
    }))
  },
})

export const markRead = mutation({
  args: { id: v.id("notifications") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) throw new Error("Not authenticated")
    const row = await ctx.db.get(args.id)
    if (!row || row.userId !== userId) throw new Error("Not found")
    await ctx.db.patch(args.id, { readAt: Date.now() })
    return null
  },
})

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) throw new Error("Not authenticated")
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const now = Date.now()
    for (const row of rows) {
      if (!row.readAt) await ctx.db.patch(row._id, { readAt: now })
    }
    return null
  },
})
