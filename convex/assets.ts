import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import type { Id } from "./_generated/dataModel"
import {
  MAX_NAME,
  MAX_PENDING_UPLOADS,
  MAX_UPLOADS_PER_USER,
  UPLOAD_TICKET_TTL_MS,
  clip,
} from "./limits"

const MAX_ASSET_CHARS = 800_000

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

function mapAsset(row: {
  _id: Id<"assets">
  kind: "palette" | "font" | "logo" | "token"
  name: string
  data: unknown
  createdAt: number
  orgId?: Id<"orgs">
}) {
  return {
    id: row._id,
    kind: row.kind,
    name: row.name,
    data: row.data,
    createdAt: row.createdAt,
    orgId: row.orgId,
  }
}

export const list = query({
  args: { kind: v.optional(kindValidator) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []

    const personal = args.kind
      ? await ctx.db
          .query("assets")
          .withIndex("by_user_kind", (q) =>
            q.eq("userId", userId).eq("kind", args.kind!),
          )
          .collect()
      : (
          await Promise.all(
            (["palette", "font", "logo", "token"] as const).map((kind) =>
              ctx.db
                .query("assets")
                .withIndex("by_user_kind", (q) =>
                  q.eq("userId", userId).eq("kind", kind),
                )
                .collect(),
            ),
          )
        ).flat()

    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()
    const orgRows = []
    for (const membership of memberships) {
      const rows = await ctx.db
        .query("assets")
        .withIndex("by_org", (q) => q.eq("orgId", membership.orgId))
        .collect()
      orgRows.push(
        ...rows.filter((row) => (args.kind ? row.kind === args.kind : true)),
      )
    }

    const map = new Map<string, ReturnType<typeof mapAsset>>()
    for (const row of [...personal.filter((r) => !r.orgId), ...orgRows]) {
      map.set(row._id, mapAsset(row))
    }
    return [...map.values()].sort((a, b) => b.createdAt - a.createdAt)
  },
})

export const create = mutation({
  args: {
    kind: kindValidator,
    name: v.string(),
    data: v.any(),
    orgId: v.optional(v.id("orgs")),
  },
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
        throw new Error("Not allowed to save team assets")
      }
    }
    const name = clip(args.name, MAX_NAME) || "Asset"
    let size = 0
    try {
      size = JSON.stringify(args.data)?.length ?? 0
    } catch {
      throw new Error("Invalid asset")
    }
    if (size > MAX_ASSET_CHARS) throw new Error("Asset too large")
    return await ctx.db.insert("assets", {
      userId,
      orgId: args.orgId,
      kind: args.kind,
      name,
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
    if (!row) throw new Error("Asset not found")
    if (row.orgId) {
      const membership = await ctx.db
        .query("memberships")
        .withIndex("by_org_user", (q) =>
          q.eq("orgId", row.orgId!).eq("userId", userId),
        )
        .unique()
      if (!membership || membership.role === "viewer") {
        throw new Error("Asset not found")
      }
      if (membership.role !== "owner" && row.userId !== userId) {
        throw new Error("Asset not found")
      }
    } else if (row.userId !== userId) {
      throw new Error("Asset not found")
    }
    await ctx.db.delete(args.id)
    return null
  },
})

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx)
    const now = Date.now()
    const rows = await ctx.db
      .query("uploads")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect()

    let pending = 0
    let claimed = 0
    for (const row of rows) {
      if (row.storageId) {
        claimed += 1
        continue
      }
      if (now - row.createdAt > UPLOAD_TICKET_TTL_MS) {
        await ctx.db.delete(row._id)
        continue
      }
      pending += 1
    }
    if (claimed >= MAX_UPLOADS_PER_USER) throw new Error("Upload limit reached")
    if (pending >= MAX_PENDING_UPLOADS) throw new Error("Too many pending uploads")

    const ticketId = await ctx.db.insert("uploads", {
      userId,
      createdAt: now,
    })
    const uploadUrl = await ctx.storage.generateUploadUrl()
    return { uploadUrl, ticketId }
  },
})

export const claimUpload = mutation({
  args: {
    ticketId: v.id("uploads"),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const ticket = await ctx.db.get(args.ticketId)
    if (!ticket || ticket.userId !== userId) throw new Error("Upload not found")
    if (ticket.storageId) {
      if (ticket.storageId === args.storageId) return ticket.storageId
      throw new Error("Upload already claimed")
    }
    if (Date.now() - ticket.createdAt > UPLOAD_TICKET_TTL_MS) {
      await ctx.db.delete(ticket._id)
      throw new Error("Upload expired")
    }

    const existing = await ctx.db
      .query("uploads")
      .withIndex("by_storage", (q) => q.eq("storageId", args.storageId))
      .unique()
    if (existing) throw new Error("Upload not found")

    const url = await ctx.storage.getUrl(args.storageId)
    if (!url) throw new Error("Upload not found")

    await ctx.db.patch(ticket._id, { storageId: args.storageId })
    return args.storageId
  },
})

export const getLogoUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const upload = await ctx.db
      .query("uploads")
      .withIndex("by_storage", (q) => q.eq("storageId", args.storageId))
      .unique()
    if (!upload || upload.userId !== userId) return null
    return await ctx.storage.getUrl(args.storageId)
  },
})
