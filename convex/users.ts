import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { components } from "./_generated/api"
import { internalMutation, mutation, query } from "./_generated/server"

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    // Placeholder until the client sets a real display name (or email local-part).
    return await ctx.db.insert("users", { name: "" })
  },
})

export const setName = mutation({
  args: { name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) {
      throw new Error("Not authenticated")
    }
    const clean = args.name.trim().slice(0, 64)
    if (clean.length < 2) {
      throw new Error("Name too short")
    }
    await ctx.db.patch(userId, { name: clean })
    return null
  },
})

export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      id: v.id("users"),
      name: v.string(),
      username: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) {
      return null
    }
    const user = await ctx.db.get(userId)
    if (user === null) {
      return null
    }
    const username = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId,
    })
    const rawName = user.name?.trim() ?? ""
    const placeholders = new Set([
      "",
      "draft user",
      "lunacy user",
      "plot user",
      "penpot user",
    ])
    const isPlaceholder = placeholders.has(rawName.toLowerCase())
    return {
      id: user._id,
      // Surface a usable identity: real name, else auth username (email).
      name: isPlaceholder ? (username ?? rawName) : rawName,
      username: username ?? "",
    }
  },
})
