import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { requireUser } from "./access"
import { mutation, query } from "./_generated/server"
import { makeShareToken } from "./shareToken"
import {
  publicShareLinks,
  publicShareShapes,
  visibleShareIds,
} from "./sharePublic"

export const listForFile = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId) return []
    const rows = await ctx.db
      .query("shares")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    return rows
      .filter((s) => !s.revokedAt)
      .map((s) => ({
        id: s._id,
        token: s.token,
        createdAt: s.createdAt,
        commentsEnabled: s.commentsEnabled ?? false,
      }))
  },
})

export const create = mutation({
  args: {
    fileId: v.id("files"),
    commentsEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId || file.deletedAt) {
      throw new Error("File not found")
    }

    const existing = await ctx.db
      .query("shares")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const active = existing.find((s) => !s.revokedAt)
    if (active) {
      if (args.commentsEnabled !== undefined) {
        await ctx.db.patch(active._id, {
          commentsEnabled: args.commentsEnabled,
        })
      }
      return { token: active.token, id: active._id }
    }

    const token = makeShareToken()
    const id = await ctx.db.insert("shares", {
      fileId: args.fileId,
      token,
      createdBy: userId,
      createdAt: Date.now(),
      commentsEnabled: args.commentsEnabled ?? false,
    })
    return { token, id }
  },
})

export const revoke = mutation({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId) throw new Error("File not found")
    const rows = await ctx.db
      .query("shares")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    for (const row of rows) {
      if (!row.revokedAt) {
        await ctx.db.patch(row._id, { revokedAt: Date.now() })
      }
    }
    return null
  },
})

/** Public view-only lookup — no auth required. */
export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const token = args.token.trim()
    if (!token || token.length < 16 || token.length > 128) return null
    const share = await ctx.db
      .query("shares")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique()
    if (!share || share.revokedAt) return null
    const file = await ctx.db.get(share.fileId)
    if (!file || file.deletedAt) return null
    const shapes = publicShareShapes(file.shapes)
    const visibleIds = visibleShareIds(file.shapes)
    return {
      name: file.name,
      shapes,
      tokens: file.tokens ?? [],
      prototypeLinks: publicShareLinks(file.prototypeLinks ?? [], visibleIds),
      pages: file.pages ?? [],
      activeBoardId: file.activeBoardId,
      tokenMode: file.tokenMode ?? "light",
      updatedAt: file.updatedAt,
      token: share.token,
      commentsEnabled: share.commentsEnabled ?? false,
    }
  },
})
