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
})
