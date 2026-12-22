import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { assertLiveFile, canEdit, canView, fileAccess, requireUser } from "./access"
import { assertShapes } from "./limits"
import { mutation, query } from "./_generated/server"

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    try {
      const { role } = await fileAccess(ctx, args.fileId, userId)
      if (!canView(role)) return []
    } catch {
      return []
    }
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
    try {
      const { role } = await fileAccess(ctx, row.fileId, userId)
      if (!canView(role)) return null
    } catch {
      return null
    }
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
    const { role } = await fileAccess(ctx, args.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")
    const file = await ctx.db.get(args.fileId)
    if (!file) throw new Error("Not allowed")
    assertLiveFile(file)
    assertShapes(args.shapes)
    const existing = await ctx.db
      .query("fileVersions")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    if (existing.length >= 80) {
      const oldest = existing.sort((a, b) => a.createdAt - b.createdAt)[0]
      if (oldest) await ctx.db.delete(oldest._id)
    }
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
    const { file, role } = await fileAccess(ctx, row.fileId, userId)
    if (!canEdit(role)) throw new Error("Not allowed")
    assertLiveFile(file)
    assertShapes(row.shapes)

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
