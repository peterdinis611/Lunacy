import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

const COLORS = ["#ff3270", "#31efb8", "#ffb020", "#38bdf8", "#a855f7", "#f97316"]

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("presence")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const cutoff = Date.now() - 20_000
    return rows
      .filter((row) => row.updatedAt >= cutoff)
      .map((row) => ({
        userId: row.userId,
        name: row.name,
        color: row.color,
        x: row.x,
        y: row.y,
        updatedAt: row.updatedAt,
      }))
  },
})

export const heartbeat = mutation({
  args: {
    fileId: v.id("files"),
    name: v.string(),
    x: v.number(),
    y: v.number(),
    guestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const authId = await getAuthUserId(ctx)
    const userId = authId ?? args.guestId ?? `guest-${Date.now()}`
    const name = args.name.trim() || "Guest"
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const mine = existing.find((row) => row.userId === userId)
    const color =
      mine?.color ?? COLORS[Math.abs(hash(userId)) % COLORS.length]!
    if (mine) {
      await ctx.db.patch(mine._id, {
        name,
        x: args.x,
        y: args.y,
        updatedAt: Date.now(),
      })
      return { userId, color }
    }
    await ctx.db.insert("presence", {
      fileId: args.fileId,
      userId,
      name,
      color,
      x: args.x,
      y: args.y,
      updatedAt: Date.now(),
    })
    return { userId, color }
  },
})

function hash(value: string) {
  let h = 0
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0
  return h
}
