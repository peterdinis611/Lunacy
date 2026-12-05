import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  users: defineTable({
    name: v.string(),
  }),
  files: defineTable({
    userId: v.id("users"),
    name: v.string(),
    shapes: v.any(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  shares: defineTable({
    fileId: v.id("files"),
    token: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    revokedAt: v.optional(v.number()),
    commentsEnabled: v.optional(v.boolean()),
  })
    .index("by_token", ["token"])
    .index("by_file", ["fileId"]),
  fileVersions: defineTable({
    fileId: v.id("files"),
    userId: v.id("users"),
    label: v.optional(v.string()),
    shapes: v.any(),
    createdAt: v.number(),
  }).index("by_file", ["fileId", "createdAt"]),
  assets: defineTable({
    userId: v.id("users"),
    kind: v.union(
      v.literal("palette"),
      v.literal("font"),
      v.literal("logo"),
    ),
    name: v.string(),
    data: v.any(),
    createdAt: v.number(),
  }).index("by_user_kind", ["userId", "kind"]),
  presence: defineTable({
    fileId: v.id("files"),
    userId: v.string(),
    name: v.string(),
    color: v.string(),
    x: v.number(),
    y: v.number(),
    updatedAt: v.number(),
  }).index("by_file", ["fileId"]),
  comments: defineTable({
    fileId: v.id("files"),
    shapeId: v.string(),
    userId: v.string(),
    authorName: v.string(),
    body: v.string(),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
  }).index("by_file", ["fileId"]),
})
