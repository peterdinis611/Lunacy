import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("comments")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    return rows
      .map((row) => ({
        id: row._id,
        shapeId: row.shapeId,
        userId: row.userId,
        authorName: row.authorName,
        body: row.body,
        createdAt: row.createdAt,
        resolvedAt: row.resolvedAt,
      }))
      .sort((a, b) => a.createdAt - b.createdAt)
  },
})

export const add = mutation({
  args: {
    fileId: v.id("files"),
    shapeId: v.string(),
    body: v.string(),
    authorName: v.string(),
    guestId: v.optional(v.string()),
    shareToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const body = args.body.trim()
    if (!body) throw new Error("Empty comment")
    const authId = await getAuthUserId(ctx)
    const file = await ctx.db.get(args.fileId)
    if (!file) throw new Error("File not found")

    if (authId && file.userId === authId) {
      // owner ok
    } else if (args.shareToken) {
      const share = await ctx.db
        .query("shares")
        .withIndex("by_token", (q) => q.eq("token", args.shareToken!))
        .unique()
      if (!share || share.revokedAt || share.fileId !== args.fileId) {
        throw new Error("Share not found")
      }
      if (!share.commentsEnabled) throw new Error("Comments disabled")
    } else {
      throw new Error("Not allowed")
    }

    return await ctx.db.insert("comments", {
      fileId: args.fileId,
      shapeId: args.shapeId,
      userId: authId ?? args.guestId ?? "guest",
      authorName: args.authorName.trim() || "Guest",
      body,
      createdAt: Date.now(),
    })
  },
})

export const resolve = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) throw new Error("Not authenticated")
    const row = await ctx.db.get(args.id)
    if (!row) throw new Error("Comment not found")
    const file = await ctx.db.get(row.fileId)
    if (!file || file.userId !== userId) throw new Error("Not allowed")
    await ctx.db.patch(args.id, { resolvedAt: Date.now() })
    return null
  },
})
