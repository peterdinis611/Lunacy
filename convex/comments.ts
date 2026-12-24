import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { assertLiveFile, canView, fileAccess } from "./access"
import { displayNameFor } from "./identity"
import { MAX_COMMENT, MAX_GUEST_NAME, clip } from "./limits"
import { visibleShareIds } from "./sharePublic"
import { mutation, query } from "./_generated/server"
import type { Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"

const GUEST_WINDOW_MS = 60_000
const GUEST_MAX = 8
const GUEST_SHARE_MAX = 40
const AUTH_WINDOW_MS = 60_000
const AUTH_MAX = 30
const GUEST_ID = /^[A-Za-z0-9_-]{8,64}$/

function guestActor(shareId: string, guestId: string | undefined) {
  const id = (guestId ?? "").trim()
  if (!GUEST_ID.test(id)) throw new Error("Invalid guest")
  return `guest:${shareId}:${id}`
}

async function shareForToken(ctx: QueryCtx | MutationCtx, token: string) {
  const share = await ctx.db
    .query("shares")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique()
  if (!share || share.revokedAt) return null
  const file = await ctx.db.get(share.fileId)
  if (!file || file.deletedAt) return null
  return { share, file }
}

async function memberIds(ctx: QueryCtx | MutationCtx, fileId: Id<"files">) {
  const file = await ctx.db.get(fileId)
  const ids = new Set<Id<"users">>()
  if (!file) return ids
  ids.add(file.userId)
  const members = await ctx.db
    .query("fileMembers")
    .withIndex("by_file", (q) => q.eq("fileId", fileId))
    .collect()
  for (const row of members) ids.add(row.userId)
  if (file.orgId) {
    const orgMembers = await ctx.db
      .query("memberships")
      .withIndex("by_org", (q) => q.eq("orgId", file.orgId!))
      .collect()
    for (const row of orgMembers) ids.add(row.userId)
  }
  return ids
}

export const list = query({
  args: {
    fileId: v.optional(v.id("files")),
    shareToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    let fileId = args.fileId ?? null
    let guest = false

    if (args.shareToken) {
      const found = await shareForToken(ctx, args.shareToken.trim())
      if (!found || !found.share.commentsEnabled) return []
      fileId = found.file._id
      guest = true
      if (userId !== null) {
        try {
          const access = await fileAccess(ctx, fileId, userId)
          if (canView(access.role) && !access.file.deletedAt) guest = false
        } catch {
          guest = true
        }
      }
    } else if (userId !== null && fileId) {
      try {
        const { file, role } = await fileAccess(ctx, fileId, userId)
        if (!canView(role) || file.deletedAt) return []
      } catch {
        return []
      }
    } else {
      return []
    }

    if (!fileId) return []
    const rows = await ctx.db
      .query("comments")
      .withIndex("by_file", (q) => q.eq("fileId", fileId!))
      .collect()
    const file = await ctx.db.get(fileId)
    const visibleIds = guest ? visibleShareIds(file?.shapes) : null
    return rows
      .filter((row) => (visibleIds ? visibleIds.has(row.shapeId) : true))
      .map((row) => ({
        id: row._id,
        shapeId: row.shapeId,
        userId: guest ? undefined : row.userId,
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
    fileId: v.optional(v.id("files")),
    shapeId: v.string(),
    body: v.string(),
    authorName: v.optional(v.string()),
    guestId: v.optional(v.string()),
    shareToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const body = clip(args.body, MAX_COMMENT)
    if (!body) throw new Error("Empty comment")
    const authId = await getAuthUserId(ctx)
    const shapeId = clip(args.shapeId, 64)
    if (!shapeId) throw new Error("Not allowed")

    let fileId = args.fileId ?? null
    let authorName = "Guest"
    let actorId = "guest"

    if (args.shareToken) {
      const found = await shareForToken(ctx, args.shareToken.trim())
      if (!found) throw new Error("Share not found")
      if (!found.share.commentsEnabled) throw new Error("Comments disabled")
      fileId = found.file._id
      if (authId) {
        authorName = await displayNameFor(ctx, authId)
        actorId = authId
      } else {
        authorName = clip(args.authorName ?? "Guest", MAX_GUEST_NAME) || "Guest"
        actorId = guestActor(found.share._id, args.guestId)
      }
    } else if (authId && fileId) {
      const { file, role } = await fileAccess(ctx, fileId, authId)
      if (!canView(role)) throw new Error("Not allowed")
      assertLiveFile(file)
      authorName = await displayNameFor(ctx, authId)
      actorId = authId
    } else {
      throw new Error("Not allowed")
    }

    const file = await ctx.db.get(fileId)
    if (!file) throw new Error("Not allowed")
    const shapes = Array.isArray(file.shapes) ? file.shapes : []
    const guestShare = Boolean(args.shareToken) && !authId
    const visibleIds = guestShare ? visibleShareIds(file.shapes) : null
    const shapeOk = shapes.some(
      (shape) =>
        shape &&
        typeof shape === "object" &&
        String((shape as { id?: unknown }).id) === shapeId,
    )
    if (!shapeOk) throw new Error("Not allowed")
    if (visibleIds && !visibleIds.has(shapeId)) throw new Error("Not allowed")

    const since = Date.now() - (authId ? AUTH_WINDOW_MS : GUEST_WINDOW_MS)
    const fileComments = await ctx.db
      .query("comments")
      .withIndex("by_file", (q) => q.eq("fileId", fileId!))
      .collect()
    const recent = fileComments.filter(
      (row) => row.createdAt >= since && row.userId === actorId,
    )
    if (recent.length >= (authId ? AUTH_MAX : GUEST_MAX)) {
      throw new Error("Too many comments")
    }
    if (guestShare) {
      const shareRecent = fileComments.filter(
        (row) =>
          row.createdAt >= since && String(row.userId).startsWith("guest:"),
      )
      if (shareRecent.length >= GUEST_SHARE_MAX) {
        throw new Error("Too many comments")
      }
    }

    const commentId = await ctx.db.insert("comments", {
      fileId,
      shapeId,
      userId: actorId,
      authorName,
      body,
      createdAt: Date.now(),
    })

    const mentions = [...body.matchAll(/@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+|[a-zA-Z0-9._-]+)/g)].map(
      (m) => m[1]!.toLowerCase(),
    )
    if (mentions.length > 0) {
      const allowed = await memberIds(ctx, fileId)
      for (const memberId of allowed) {
        if (authId && memberId === authId) continue
        const name = (await displayNameFor(ctx, memberId)).toLowerCase()
        if (!mentions.includes(name)) continue
        await ctx.db.insert("notifications", {
          userId: memberId,
          fileId,
          kind: "mention",
          body: `${authorName} mentioned you: ${body.slice(0, 120)}`,
          fromName: authorName,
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
