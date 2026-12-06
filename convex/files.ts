import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import type { Doc, Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"
import { mutation, query } from "./_generated/server"

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

type Access = "owner" | "editor" | "viewer" | null

async function fileAccess(
  ctx: QueryCtx | MutationCtx,
  fileId: Id<"files">,
  userId: Id<"users">,
): Promise<{ file: Doc<"files">; role: Access }> {
  const file = await ctx.db.get(fileId)
  if (!file) throw new Error("File not found")
  if (file.userId === userId) return { file, role: "owner" }

  const member = await ctx.db
    .query("fileMembers")
    .withIndex("by_file_user", (q) => q.eq("fileId", fileId).eq("userId", userId))
    .unique()
  if (member) return { file, role: member.role }

  if (file.orgId) {
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", file.orgId!).eq("userId", userId),
      )
      .unique()
    if (membership) return { file, role: membership.role }
  }

  return { file, role: null }
}

function canEdit(role: Access) {
  return role === "owner" || role === "editor"
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []

    const owned = await ctx.db
      .query("files")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()

    const memberships = await ctx.db
      .query("fileMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()

    const shared: Doc<"files">[] = []
    for (const m of memberships) {
      const file = await ctx.db.get(m.fileId)
      if (file && file.userId !== userId) shared.push(file)
    }

    const orgMemberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const orgFiles: Doc<"files">[] = []
    for (const m of orgMemberships) {
      const rows = await ctx.db
        .query("files")
        .withIndex("by_org", (q) => q.eq("orgId", m.orgId))
        .collect()
      for (const f of rows) {
        if (f.userId !== userId) orgFiles.push(f)
      }
    }

    const map = new Map<string, Doc<"files">>()
    for (const f of [...owned, ...shared, ...orgFiles]) map.set(f._id, f)

    return [...map.values()]
      .map((file) => ({
        id: file._id,
        name: file.name,
        updatedAt: file.updatedAt,
        shapes: file.shapes,
        tokens: file.tokens,
        prototypeLinks: file.prototypeLinks,
        orgId: file.orgId,
        isOwner: file.userId === userId,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  },
})

export const get = query({
  args: { id: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    try {
      const { file, role } = await fileAccess(ctx, args.id, userId)
      if (!role) return null
      return {
        id: file._id,
        name: file.name,
        updatedAt: file.updatedAt,
        shapes: file.shapes,
        tokens: file.tokens ?? [],
        prototypeLinks: file.prototypeLinks ?? [],
        activeBoardId: file.activeBoardId,
        orgId: file.orgId,
        role,
      }
    } catch {
      return null
    }
  },
})

export const create = mutation({
  args: {
    name: v.string(),
    shapes: v.any(),
    tokens: v.optional(v.any()),
    prototypeLinks: v.optional(v.any()),
    orgId: v.optional(v.id("orgs")),
  },
  returns: v.id("files"),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    if (args.orgId) {
      const membership = await ctx.db
        .query("memberships")
        .withIndex("by_org_user", (q) =>
          q.eq("orgId", args.orgId!).eq("userId", userId),
        )
        .unique()
      if (!membership || membership.role === "viewer") {
        throw new Error("Not allowed to create in org")
      }
    }
    const name = args.name.trim() || "Nový návrh"
    return await ctx.db.insert("files", {
      userId,
      name,
      shapes: args.shapes,
      tokens: args.tokens ?? [],
      prototypeLinks: args.prototypeLinks ?? [],
      orgId: args.orgId,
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
    const { file, role } = await fileAccess(ctx, args.id, userId)
    if (!canEdit(role)) throw new Error("Not allowed")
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
    const { role } = await fileAccess(ctx, args.id, userId)
    if (role !== "owner") throw new Error("Only owner can delete")
    await ctx.db.delete(args.id)
    return null
  },
})

export const save = mutation({
  args: {
    id: v.id("files"),
    shapes: v.any(),
    name: v.optional(v.string()),
    tokens: v.optional(v.any()),
    prototypeLinks: v.optional(v.any()),
    activeBoardId: v.optional(v.string()),
    baseUpdatedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.id, userId)
    if (!canEdit(role)) throw new Error("Not allowed")

    if (
      args.baseUpdatedAt !== undefined &&
      file.updatedAt > args.baseUpdatedAt
    ) {
      return {
        conflict: true as const,
        updatedAt: file.updatedAt,
        shapes: file.shapes,
        tokens: file.tokens ?? [],
        prototypeLinks: file.prototypeLinks ?? [],
        activeBoardId: file.activeBoardId,
      }
    }

    const updatedAt = Date.now()
    const patch: Record<string, unknown> = {
      shapes: args.shapes,
      updatedAt,
    }
    if (args.name !== undefined) {
      patch.name = args.name.trim() || file.name
    }
    if (args.tokens !== undefined) patch.tokens = args.tokens
    if (args.prototypeLinks !== undefined) {
      patch.prototypeLinks = args.prototypeLinks
    }
    if (args.activeBoardId !== undefined) {
      patch.activeBoardId = args.activeBoardId
    }
    await ctx.db.patch(args.id, patch)
    return {
      conflict: false as const,
      updatedAt,
    }
  },
})

export const inviteMember = mutation({
  args: {
    fileId: v.id("files"),
    username: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { role } = await fileAccess(ctx, args.fileId, userId)
    if (role !== "owner") throw new Error("Only owner can invite")

    const users = await ctx.db.query("users").collect()
    const target =
      users.find(
        (u) => u.name.toLowerCase() === args.username.trim().toLowerCase(),
      ) ?? null
    if (!target) throw new Error("User not found — they must sign up first")
    if (target._id === userId) throw new Error("Cannot invite yourself")

    const existing = await ctx.db
      .query("fileMembers")
      .withIndex("by_file_user", (q) =>
        q.eq("fileId", args.fileId).eq("userId", target._id),
      )
      .unique()
    if (existing) {
      await ctx.db.patch(existing._id, { role: args.role })
      return existing._id
    }
    return await ctx.db.insert("fileMembers", {
      fileId: args.fileId,
      userId: target._id,
      role: args.role,
      createdAt: Date.now(),
    })
  },
})

export const listMembers = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    try {
      const { role } = await fileAccess(ctx, args.fileId, userId)
      if (!role) return []
    } catch {
      return []
    }
    const rows = await ctx.db
      .query("fileMembers")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const out = []
    for (const row of rows) {
      const user = await ctx.db.get(row.userId)
      out.push({
        id: row._id,
        userId: row.userId,
        role: row.role,
        name: user?.name ?? "User",
      })
    }
    return out
  },
})

export const removeMember = mutation({
  args: { fileId: v.id("files"), memberId: v.id("fileMembers") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { role } = await fileAccess(ctx, args.fileId, userId)
    if (role !== "owner") throw new Error("Only owner can remove members")
    const row = await ctx.db.get(args.memberId)
    if (!row || row.fileId !== args.fileId) throw new Error("Not found")
    await ctx.db.delete(args.memberId)
    return null
  },
})
