import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { requireUser } from "./access"
import { mutation, query } from "./_generated/server"
import { MAX_FOLDERS_PER_USER } from "./limits"

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const rows = await ctx.db
      .query("folders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    return rows
      .map((row) => ({
        id: row._id,
        name: row.name,
        createdAt: row.createdAt,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  },
})

export const create = mutation({
  args: { name: v.string() },
  returns: v.id("folders"),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const existing = await ctx.db
      .query("folders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    if (existing.length >= MAX_FOLDERS_PER_USER) {
      throw new Error("Too many folders")
    }
    const name = args.name.trim().slice(0, 48) || "Folder"
    return await ctx.db.insert("folders", {
      userId,
      name,
      createdAt: Date.now(),
    })
  },
})

export const rename = mutation({
  args: { id: v.id("folders"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const folder = await ctx.db.get(args.id)
    if (!folder || folder.userId !== userId) throw new Error("Folder not found")
    await ctx.db.patch(args.id, {
      name: args.name.trim().slice(0, 48) || folder.name,
    })
    return null
  },
})

export const remove = mutation({
  args: { id: v.id("folders") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const folder = await ctx.db.get(args.id)
    if (!folder || folder.userId !== userId) throw new Error("Folder not found")
    const files = await ctx.db
      .query("files")
      .withIndex("by_folder", (q) => q.eq("folderId", args.id))
      .collect()
    for (const file of files) {
      await ctx.db.patch(file._id, { folderId: undefined })
    }
    await ctx.db.delete(args.id)
    return null
  },
})
