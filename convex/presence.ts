import { getAuthUserId } from "@convex-dev/auth/server"
import { v } from "convex/values"
import { assertLiveFile, canView, fileAccess, requireUser } from "./access"
import { displayNameFor } from "./identity"
import { mutation, query } from "./_generated/server"

const COLORS = ["#ff3270", "#31efb8", "#ffb020", "#38bdf8", "#a855f7", "#f97316"]
/** Soft product limit — extra joiners become spectators. */
const MAX_EDITORS = 10
const PRESENCE_TTL_MS = 20_000

export const list = query({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return []
    try {
      const { role } = await fileAccess(ctx, args.fileId, userId)
      if (!canView(role)) return []
    } catch {
      return []
    }

    const rows = await ctx.db
      .query("presence")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const cutoff = Date.now() - PRESENCE_TTL_MS
    return rows
      .filter((row) => row.updatedAt >= cutoff)
      .map((row) => ({
        userId: row.userId,
        name: row.name,
        color: row.color,
        x: row.x,
        y: row.y,
        selectedIds: row.selectedIds ?? [],
        activePageId: row.activePageId,
        activeBoardId: row.activeBoardId,
        editingTextId: row.editingTextId ?? null,
        slot: row.slot ?? "editor",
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
    selectedIds: v.optional(v.array(v.string())),
    activePageId: v.optional(v.string()),
    activeBoardId: v.optional(v.string()),
    editingTextId: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx)
    const { file, role } = await fileAccess(ctx, args.fileId, userId)
    if (!canView(role)) throw new Error("Not allowed")
    assertLiveFile(file)

    const name = await displayNameFor(ctx, userId)
    const selectedIds = (args.selectedIds ?? []).slice(0, 64)
    const now = Date.now()
    const cutoff = now - PRESENCE_TTL_MS

    const existing = await ctx.db
      .query("presence")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    const live = existing.filter((row) => row.updatedAt >= cutoff)
    const mine = existing.find((row) => row.userId === userId)

    const editorCount = live.filter(
      (row) => row.userId !== userId && (row.slot ?? "editor") === "editor",
    ).length

    let slot: "editor" | "spectator" = mine?.slot ?? "editor"
    if (!mine || (mine.slot ?? "editor") === "spectator") {
      // Soft limit: new / returning users beyond cap become spectators.
      slot = editorCount >= MAX_EDITORS ? "spectator" : "editor"
    } else {
      slot = "editor"
    }

    const color =
      mine?.color ?? COLORS[Math.abs(hash(userId)) % COLORS.length]!

    const patch = {
      name,
      color,
      x: args.x,
      y: args.y,
      selectedIds,
      activePageId: args.activePageId,
      activeBoardId: args.activeBoardId,
      editingTextId: args.editingTextId ?? undefined,
      slot,
      updatedAt: now,
    }

    if (mine) {
      await ctx.db.patch(mine._id, patch)
    } else {
      await ctx.db.insert("presence", {
        fileId: args.fileId,
        userId,
        ...patch,
      })
    }

    return {
      userId,
      color,
      slot,
      limited: slot === "spectator",
      editorsOnline: editorCount + (slot === "editor" ? 1 : 0),
      maxEditors: MAX_EDITORS,
    }
  },
})

export const leave = mutation({
  args: { fileId: v.id("files") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (userId === null) return null
    const rows = await ctx.db
      .query("presence")
      .withIndex("by_file", (q) => q.eq("fileId", args.fileId))
      .collect()
    for (const row of rows) {
      if (row.userId === userId) await ctx.db.delete(row._id)
    }
    return null
  },
})

function hash(value: string) {
  let h = 0
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0
  return h
}
