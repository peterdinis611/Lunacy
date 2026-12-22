import { components } from "./_generated/api"
import type { Id } from "./_generated/dataModel"
import type { MutationCtx, QueryCtx } from "./_generated/server"

export async function displayNameFor(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
) {
  const user = await ctx.db.get(userId)
  const username = await ctx.runQuery(components.authUsername.public.getUsername, {
    userId,
  })
  const raw = user?.name?.trim() ?? ""
  return raw || username || "User"
}

export async function userIdByEmail(
  ctx: QueryCtx | MutationCtx,
  email: string,
) {
  const needle = email.trim().toLowerCase()
  if (!needle || needle.length > 128 || !needle.includes("@")) return null
  const userId = await ctx.runQuery(
    components.authUsername.public.getUserIdByUsername,
    { username: needle },
  )
  return (userId as Id<"users"> | null) ?? null
}
