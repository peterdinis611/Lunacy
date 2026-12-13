import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { canEdit, canView, fileAccess } from "./access"
import { mutation, query } from "./_generated/server"

export const list = query({
  args: {
    fileId: v.id("files"),
    shareToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    let allowed = false
    if (userId !== null) {
      try {
        const { role } = await fileAccess(ctx, args.fileId, userId)
        allowed = canView(role)
      } catch {
        allowed = false
      }
    }
    if (!allowed && args.shareToken) {
      const share = await ctx.db
        .query("shares")
        .withIndex("by_token", (q) => q.eq("token", args.shareToken!))
        .unique()
      allowed = Boolean(
        share &&
          !share.revokedAt &&
          share.fileId === args.fileId &&
          share.commentsEnabled,
      )
    }
    if (!allowed) return []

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

    if (authId) {
      const { role } = await fileAccess(ctx, args.fileId, authId)
      // Viewers may comment; editors/owners always can.
      if (!canView(role) && !canEdit(role)) throw new Error("Not allowed")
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

    const commentId = await ctx.db.insert("comments", {
      fileId: args.fileId,
      shapeId: args.shapeId,
      userId: authId ?? args.guestId ?? "guest",
      authorName: args.authorName.trim() || "Guest",
      body,
      createdAt: Date.now(),
    })

    // @mentions → notifications (match users by display name)
    const mentions = [...body.matchAll(/@([a-zA-Z0-9._-]+)/g)].map((m) =>
      m[1]!.toLowerCase(),
    )
    if (mentions.length > 0) {
      const users = await ctx.db.query("users").collect()
      for (const user of users) {
        const name = (user.name || "").toLowerCase()
        if (!name || !mentions.some((m) => name.includes(m))) continue
        if (authId && user._id === authId) continue
        await ctx.db.insert("notifications", {
          userId: user._id,
          fileId: args.fileId,
          kind: "mention",
          body: `${args.authorName.trim() || "Someone"} mentioned you: ${body.slice(0, 120)}`,
          fromName: args.authorName.trim() || "Guest",
          createdAt: Date.now(),
        })
      }
    }

    return commentId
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
