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

const kindValidator = v.union(
  v.literal("palette"),
  v.literal("font"),
  v.literal("logo"),
  v.literal("token"),
)

export const list = query({
  args: { kind: v.optional(kindValidator) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    if (args.kind) {
      return await ctx.db
        .query("assets")
        .withIndex("by_user_kind", (q) =>
          q.eq("userId", userId).eq("kind", args.kind!),
        )
        .collect()
        .then((rows) =>
          rows
            .map((row) => ({
              id: row._id,
              kind: row.kind,
              name: row.name,
              data: row.data,
              createdAt: row.createdAt,
            }))
            .sort((a, b) => b.createdAt - a.createdAt),
        )
    }
    const rows = await ctx.db.query("assets").collect()
    return rows
      .filter((row) => row.userId === userId)
      .map((row) => ({
        id: row._id,
        kind: row.kind,
        name: row.name,
        data: row.data,
        createdAt: row.createdAt,
      }))
      .sort((a, b) => b.createdAt - a.createdAt)
  },
})

export const create = mutation({
  args: {
    kind: kindValidator,
    name: v.string(),
    data: v.any(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    return await ctx.db.insert("assets", {
      userId,
      kind: args.kind,
      name: args.name.trim() || "Asset",
      data: args.data,
      createdAt: Date.now(),
    })
  },
})

export const remove = mutation({
  args: { id: v.id("assets") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const row = await ctx.db.get(args.id)
    if (!row || row.userId !== userId) throw new Error("Asset not found")
    await ctx.db.delete(args.id)
    return null
  },
})

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx)
    return await ctx.storage.generateUploadUrl()
  },
})

export const getLogoUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId)
  },
})
