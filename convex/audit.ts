import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

export const listForFile = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const file = await ctx.db.get(args.fileId)
    if (!file) return []
    // owner or member can read
    if (file.userId !== userId) {
      const member = await ctx.db
        .query("fileMembers")
        .withIndex("by_file_user", (q) =>
          q.eq("fileId", args.fileId).eq("userId", userId),
        )
        .unique()
      if (!member) return []
    }
    const rows = await ctx.db
      .query("auditLog")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .order("desc")
      .take(50)
    return rows.map((r) => ({
      id: r._id,
      action: r.action,
      userName: r.userName,
      meta: r.meta,
      createdAt: r.createdAt,
    }))
  },
})

export const record = mutation({
  args: {
    fileId: v.id("files"),
    action: v.string(),
    userName: v.string(),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    return await ctx.db.insert("auditLog", {
      fileId: args.fileId,
      userId: userId ?? "system",
      userName: args.userName.trim() || "User",
      action: args.action,
      meta: args.meta,
      createdAt: Date.now(),
    })
  },
})
