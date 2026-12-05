import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

function makeToken() {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let out = ""
  for (let i = 0; i < 22; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]!
  }
  return out
}

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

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
    if (!file || file.userId !== userId) throw new Error("File not found")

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

    const token = makeToken()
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
    if (!token) return null
    const share = await ctx.db
      .query("shares")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique()
    if (!share || share.revokedAt) return null
    const file = await ctx.db.get(share.fileId)
    if (!file) return null
    return {
      name: file.name,
      shapes: file.shapes,
      updatedAt: file.updatedAt,
      token: share.token,
      commentsEnabled: share.commentsEnabled ?? false,
      fileId: file._id,
    }
  },
})
