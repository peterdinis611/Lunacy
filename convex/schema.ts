import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

const orgRole = v.union(
  v.literal("owner"),
  v.literal("editor"),
  v.literal("viewer"),
)

export default defineSchema({
  users: defineTable({
    name: v.string(),
  }),
  orgs: defineTable({
    name: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    defaultTokens: v.optional(v.any()),
  }).index("by_creator", ["createdBy"]),
  memberships: defineTable({
    orgId: v.id("orgs"),
    userId: v.id("users"),
    role: orgRole,
    createdAt: v.number(),
  })
    .index("by_org", ["orgId"])
    .index("by_user", ["userId"])
    .index("by_org_user", ["orgId", "userId"]),
  files: defineTable({
    userId: v.id("users"),
    name: v.string(),
    shapes: v.any(),
    tokens: v.optional(v.any()),
    prototypeLinks: v.optional(v.any()),
    /** Page tree metadata (id, name, order). */
    pages: v.optional(v.any()),
    activePageId: v.optional(v.string()),
    activeBoardId: v.optional(v.string()),
    orgId: v.optional(v.id("orgs")),
    folderId: v.optional(v.id("folders")),
    deletedAt: v.optional(v.number()),
    tokenMode: v.optional(v.union(v.literal("light"), v.literal("dark"))),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_org", ["orgId"])
    .index("by_folder", ["folderId"]),
  folders: defineTable({
    userId: v.id("users"),
    name: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
  fileStars: defineTable({
    userId: v.id("users"),
    fileId: v.id("files"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_file", ["fileId"])
    .index("by_user_file", ["userId", "fileId"]),
  fileMembers: defineTable({
    fileId: v.id("files"),
    userId: v.id("users"),
    role: orgRole,
    createdAt: v.number(),
  })
    .index("by_file", ["fileId"])
    .index("by_user", ["userId"])
    .index("by_file_user", ["fileId", "userId"]),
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
    orgId: v.optional(v.id("orgs")),
    kind: v.union(
      v.literal("palette"),
      v.literal("font"),
      v.literal("logo"),
      v.literal("token"),
    ),
    name: v.string(),
    data: v.any(),
    createdAt: v.number(),
  })
    .index("by_user_kind", ["userId", "kind"])
    .index("by_org", ["orgId"]),
  uploads: defineTable({
    userId: v.id("users"),
    storageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_storage", ["storageId"]),
  presence: defineTable({
    fileId: v.id("files"),
    userId: v.string(),
    name: v.string(),
    color: v.string(),
    x: v.number(),
    y: v.number(),
    /** Soft collab: selection + focus context (Presence 2.0). */
    selectedIds: v.optional(v.array(v.string())),
    activePageId: v.optional(v.string()),
    activeBoardId: v.optional(v.string()),
    editingTextId: v.optional(v.string()),
    slot: v.optional(v.union(v.literal("editor"), v.literal("spectator"))),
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
  shapeLocks: defineTable({
    fileId: v.id("files"),
    shapeId: v.string(),
    userId: v.string(),
    userName: v.string(),
    updatedAt: v.number(),
  })
    .index("by_file", ["fileId"])
    .index("by_file_shape", ["fileId", "shapeId"]),
  libraries: defineTable({
    userId: v.id("users"),
    orgId: v.optional(v.id("orgs")),
    name: v.string(),
    shapes: v.any(),
    tokens: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_org", ["orgId"]),
  notifications: defineTable({
    userId: v.id("users"),
    fileId: v.optional(v.id("files")),
    kind: v.string(),
    body: v.string(),
    fromName: v.string(),
    readAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId", "createdAt"])
    .index("by_file", ["fileId"]),
  auditLog: defineTable({
    fileId: v.id("files"),
    userId: v.string(),
    userName: v.string(),
    action: v.string(),
    meta: v.optional(v.any()),
    createdAt: v.number(),
  }).index("by_file", ["fileId", "createdAt"]),
})
