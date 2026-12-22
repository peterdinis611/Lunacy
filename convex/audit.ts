import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { assertLiveFile, canView, fileAccess, requireUser } from "./access"
import { displayNameFor } from "./identity"
import { clip } from "./limits"
import { mutation, query } from "./_generated/server"

const ACTIONS = new Set([
  "save",
  "share.create",
  "share.revoke",
  "version.create",
  "version.restore",
  "member.invite",
  "member.remove",
  "comment.add",
  "import",
])

export const listForFile = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    try {
      const { file, role } = await fileAccess(ctx, args.fileId, userId)
      if (!canView(role) || file.deletedAt) return []
    } catch {
      return []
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
    userName: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.fileId, userId)
    if (!canView(role)) throw new Error("Not allowed")
    assertLiveFile(file)

    const action = clip(args.action, 64)
    if (!ACTIONS.has(action)) throw new Error("Invalid audit action")

    let meta = args.meta
    if (meta !== undefined) {
      const raw = JSON.stringify(meta)
      if (!raw || raw.length > 2000) meta = undefined
    }

    return await ctx.db.insert("auditLog", {
      fileId: args.fileId,
      userId,
      userName: await displayNameFor(ctx, userId),
      action,
      meta,
      createdAt: Date.now(),
    })
  },
})
