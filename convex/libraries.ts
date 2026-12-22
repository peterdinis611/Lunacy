import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { assertFilePayload } from "./limits"

async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    const mine = await ctx.db
      .query("libraries")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const orgLibs = []
    for (const m of memberships) {
      const rows = await ctx.db
        .query("libraries")
        .withIndex("by_org", (q) => q.eq("orgId", m.orgId))
        .collect()
      orgLibs.push(...rows)
    }
    const map = new Map<string, (typeof mine)[0]>()
    for (const row of [...mine, ...orgLibs]) map.set(row._id, row)
    return [...map.values()]
      .map((row) => ({
        id: row._id,
        name: row.name,
        shapeCount: Array.isArray(row.shapes) ? row.shapes.length : 0,
        orgId: row.orgId,
        updatedAt: row.updatedAt,
        isOwner: row.userId === userId,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  },
})

export const get = query({
  args: { id: v.id("libraries") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const row = await ctx.db.get(args.id)
    if (!row) return null
    if (row.userId === userId) {
      return {
        id: row._id,
        name: row.name,
        shapes: row.shapes,
        tokens: row.tokens ?? [],
      }
    }
    if (row.orgId) {
      const m = await ctx.db
        .query("memberships")
        .withIndex("by_org_user", (q) =>
          q.eq("orgId", row.orgId!).eq("userId", userId),
        )
        .unique()
      if (!m) return null
      return {
        id: row._id,
        name: row.name,
        shapes: row.shapes,
        tokens: row.tokens ?? [],
      }
    }
    return null
  },
})

export const publish = mutation({
  args: {
    name: v.string(),
    shapes: v.any(),
    tokens: v.optional(v.any()),
    orgId: v.optional(v.id("orgs")),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    if (args.orgId) {
      const m = await ctx.db
        .query("memberships")
        .withIndex("by_org_user", (q) =>
          q.eq("orgId", args.orgId!).eq("userId", userId),
        )
        .unique()
      if (!m || m.role === "viewer") throw new Error("Not allowed")
    }
    assertFilePayload({ shapes: args.shapes, tokens: args.tokens, name: args.name })
    const now = Date.now()
    return await ctx.db.insert("libraries", {
      userId,
      orgId: args.orgId,
      name: args.name.trim() || "Library",
      shapes: args.shapes,
      tokens: args.tokens ?? [],
      createdAt: now,
      updatedAt: now,
    })
  },
})

export const remove = mutation({
  args: { id: v.id("libraries") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const row = await ctx.db.get(args.id)
    if (!row || row.userId !== userId) throw new Error("Not found")
    await ctx.db.delete(args.id)
    return null
  },
})
