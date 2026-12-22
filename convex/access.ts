import { getAuthUserId } from "@convex-dev/auth/server"
import type { Doc, Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"

export type Access = "owner" | "editor" | "viewer" | null

export async function requireUser(ctx: {
  auth: Parameters<typeof getAuthUserId>[0]["auth"]
  runQuery: Parameters<typeof getAuthUserId>[0]["runQuery"]
}) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new Error("Not authenticated")
  return userId
}

export async function fileAccess(
  ctx: QueryCtx | MutationCtx,
  fileId: Id<"files">,
  userId: Id<"users">,
): Promise<{ file: Doc<"files">; role: Access }> {
  const file = await ctx.db.get(fileId)
  if (!file) throw new Error("File not found")
  if (file.userId === userId) return { file, role: "owner" }

  const member = await ctx.db
    .query("fileMembers")
    .withIndex("by_file_user", (q) => q.eq("fileId", fileId).eq("userId", userId))
    .unique()
  if (member) return { file, role: member.role }

  if (file.orgId) {
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_org_user", (q) =>
        q.eq("orgId", file.orgId!).eq("userId", userId),
      )
      .unique()
    if (membership) {
      // Org owners manage the team, not someone else's file ownership.
      const role = membership.role === "owner" ? "editor" : membership.role
      return { file, role }
    }
  }

  return { file, role: null }
}

export function assertLiveFile(file: { deletedAt?: number }) {
  if (file.deletedAt) throw new Error("Not allowed")
}

export function canEdit(role: Access) {
  return role === "owner" || role === "editor"
}

export function canView(role: Access) {
  return role === "owner" || role === "editor" || role === "viewer"
}

/** Delete all rows tied to a file (members, shares, versions, collab state). */
export async function cascadeDeleteFile(
  ctx: MutationCtx,
  fileId: Id<"files">,
) {
  const tables: Array<{
    table:
      | "fileMembers"
      | "shares"
      | "fileVersions"
      | "presence"
      | "comments"
      | "shapeLocks"
      | "auditLog"
      | "notifications"
      | "fileStars"
    index: "by_file"
  }> = [
    { table: "fileMembers", index: "by_file" },
    { table: "shares", index: "by_file" },
    { table: "fileVersions", index: "by_file" },
    { table: "presence", index: "by_file" },
    { table: "comments", index: "by_file" },
    { table: "shapeLocks", index: "by_file" },
    { table: "auditLog", index: "by_file" },
    { table: "notifications", index: "by_file" },
    { table: "fileStars", index: "by_file" },
  ]

  for (const { table, index } of tables) {
    const rows = await ctx.db
      .query(table)
      .withIndex(index, (q) => q.eq("fileId", fileId))
      .collect()
    for (const row of rows) {
      await ctx.db.delete(row._id)
    }
  }

  await ctx.db.delete(fileId)
}
