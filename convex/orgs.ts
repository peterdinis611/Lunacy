import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { userIdByEmail } from "./identity"
import { MAX_NAME, MAX_ORGS_PER_USER, assertOptionalList, clip } from "./limits"

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const out = []
    for (const m of memberships) {
      const org = await ctx.db.get(m.orgId)
      if (!org) continue
      out.push({
        id: org._id,
        name: org.name,
        role: m.role,
        createdAt: org.createdAt,
      })
    }
    return out.sort((a, b) => b.createdAt - a.createdAt)
  },
})

export const getBrandKit = query({
  args: { orgId: v.id("orgs") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", userId),
      )
      .unique()
    if (!membership) return null
    const org = await ctx.db.get(args.orgId)
    if (!org) return null
    const assets = await ctx.db
      .query("assets")
      .withIndex("by_org", (q) => q.eq("orgId", args.orgId))
      .collect()
    return {
      orgId: org._id,
      name: org.name,
      defaultTokens: org.defaultTokens ?? [],
      assets: assets.map((row) => ({
        id: row._id,
        kind: row.kind,
        name: row.name,
        data: row.data,
      })),
    }
  },
})

export const setDefaultTokens = mutation({
  args: { orgId: v.id("orgs"), tokens: v.any() },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", userId),
      )
      .unique()
    if (!membership || membership.role === "viewer") {
      throw new Error("Not allowed")
    }
    assertOptionalList(args.tokens, 200, "tokens")
    await ctx.db.patch(args.orgId, { defaultTokens: args.tokens })
    return null
  },
})

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const created = await ctx.db
      .query("orgs")
      .withIndex("by_creator", (q) => q.eq("createdBy", userId))
      .collect()
    if (created.length >= MAX_ORGS_PER_USER) throw new Error("Too many teams")
    const name = clip(args.name, MAX_NAME) || "Team"
    const orgId = await ctx.db.insert("orgs", {
      name,
      createdBy: userId,
      createdAt: Date.now(),
    })
    await ctx.db.insert("memberships", {
      orgId,
      userId,
      role: "owner",
      createdAt: Date.now(),
    })
    return orgId
  },
})

export const addMember = mutation({
  args: {
    orgId: v.id("orgs"),
    username: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const me = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", userId),
      )
      .unique()
    if (!me || me.role !== "owner") throw new Error("Only org owner can invite")

    const targetId = await userIdByEmail(ctx, args.username)
    if (!targetId) throw new Error("Could not invite that account")
    const target = { _id: targetId }

    const existing = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", target._id),
      )
      .unique()
    if (existing) {
      await ctx.db.patch(existing._id, { role: args.role })
      return existing._id
    }
    return await ctx.db.insert("memberships", {
      orgId: args.orgId,
      userId: target._id,
      role: args.role,
      createdAt: Date.now(),
    })
  },
})

export const listMembers = query({
  args: { orgId: v.id("orgs") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const me = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", userId),
      )
      .unique()
    if (!me) return []
    const rows = await ctx.db
      .query("memberships")
      .withIndex("by_org", (q) => q.eq("orgId", args.orgId))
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

export const assignFile = mutation({
  args: { fileId: v.id("files"), orgId: v.id("orgs") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const file = await ctx.db.get(args.fileId)
    if (!file || file.userId !== userId || file.deletedAt) {
      throw new Error("Only owner can assign")
    }
    const me = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", args.orgId).eq("userId", userId),
      )
      .unique()
    if (!me || me.role === "viewer") throw new Error("Not an org member")
    await ctx.db.patch(args.fileId, { orgId: args.orgId, updatedAt: Date.now() })
    return null
  },
})
