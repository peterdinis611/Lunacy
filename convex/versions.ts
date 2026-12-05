import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId) return []
    const rows = await ctx.db
      .query("fileVersions")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .order("desc")
      .take(40)
    return rows.map((row) => ({
      id: row._id,
      label: row.label,
      createdAt: row.createdAt,
      shapeCount: Array.isArray(row.shapes) ? row.shapes.length : 0,
    }))
  },
})

export const get = query({
  args: { id: v.id("fileVersions") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const row = await ctx.db.get(args.id)
    if (!row) return null
    const file = await ctx.db.get(row.fileId)
    if (!file || file.userId !== userId) return null
    return {
      id: row._id,
      label: row.label,
      createdAt: row.createdAt,
      shapes: row.shapes,
      fileId: row.fileId,
    }
  },
})

export const create = mutation({
  args: {
    fileId: v.id("files"),
    shapes: v.any(),
    label: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId) throw new Error("File not found")
    return await ctx.db.insert("fileVersions", {
      fileId: args.fileId,
      userId,
      label: args.label?.trim() || undefined,
      shapes: args.shapes,
      createdAt: Date.now(),
    })
  },
})

export const restore = mutation({
  args: { id: v.id("fileVersions") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const row = await ctx.db.get(args.id)
    if (!row) throw new Error("Version not found")
    const file = await ctx.db.get(row.fileId)
    if (!file || file.userId !== userId) throw new Error("File not found")

    // Snapshot current state before restore
    await ctx.db.insert("fileVersions", {
      fileId: file._id,
      userId,
      label: "Before restore",
      shapes: file.shapes,
      createdAt: Date.now(),
    })

    await ctx.db.patch(file._id, {
      shapes: row.shapes,
      updatedAt: Date.now(),
    })

    await ctx.db.insert("fileVersions", {
      fileId: file._id,
      userId,
      label: row.label ? `Restored: ${row.label}` : "Restored version",
      shapes: row.shapes,
      createdAt: Date.now() + 1,
    })

    return { shapes: row.shapes }
  },
})
