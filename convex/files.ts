import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) {
    throw new Error("Not authenticated")
  }
  return userId
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) {
      return []
    }
    const files = await ctx.db
      .query("files")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    return files
      .map((file) => ({
        id: file._id,
        name: file.name,
        updatedAt: file.updatedAt,
        shapes: file.shapes,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  },
})

export const get = query({
  args: { id: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) {
      return null
    }
    const file = await ctx.db.get(args.id)
    if (!file || file.userId !== userId) {
      return null
    }
    return {
      id: file._id,
      name: file.name,
      updatedAt: file.updatedAt,
      shapes: file.shapes,
    }
  },
})

export const create = mutation({
  args: {
    name: v.string(),
    shapes: v.any(),
  },
  returns: v.id("files"),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const name = args.name.trim() || "Nový návrh"
    return await ctx.db.insert("files", {
      userId,
      name,
      shapes: args.shapes,
      updatedAt: Date.now(),
    })
  },
})

export const rename = mutation({
  args: {
    id: v.id("files"),
    name: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.id)
    if (!file || file.userId !== userId) {
      throw new Error("File not found")
    }
    await ctx.db.patch(args.id, {
      name: args.name.trim() || file.name,
      updatedAt: Date.now(),
    })
    return null
  },
})

export const remove = mutation({
  args: { id: v.id("files") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.id)
    if (!file || file.userId !== userId) {
      throw new Error("File not found")
    }
    await ctx.db.delete(args.id)
    return null
  },
})

export const save = mutation({
  args: {
    id: v.id("files"),
    shapes: v.any(),
    name: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.id)
    if (!file || file.userId !== userId) {
      throw new Error("File not found")
    }
    const patch: { shapes: unknown; updatedAt: number; name?: string } = {
      shapes: args.shapes,
      updatedAt: Date.now(),
    }
    if (args.name !== undefined) {
      patch.name = args.name.trim() || file.name
    }
    await ctx.db.patch(args.id, patch)
    return null
  },
})
