import type { Locale } from "./config"
import type { Dictionary } from "./types"

/** Placeholder names written by older createUser seeds — not a real profile. */
const PLACEHOLDER_NAMES = new Set([
  "draft user",
  "lunacy user",
  "plot user",
  "penpot user",
])

function isPlaceholderName(name: string | null | undefined): boolean {
  if (!name?.trim()) return true
  return PLACEHOLDER_NAMES.has(name.trim().toLowerCase())
}

/**
 * Prefer the real display name. If the profile still has a seed placeholder,
 * fall back to the auth username (email) so the signed-in identity is visible.
 */
export function displayUserName(
  name: string | null | undefined,
  username?: string | null,
): string {
  if (!isPlaceholderName(name)) return name!.trim()
  const handle = username?.trim()
  if (handle) return handle
  return name?.trim() || "User"
}

export function formatFileCount(
  count: number,
  locale: Locale,
  dict: Dictionary,
): string {
  const n = String(count)
  if (locale === "en") {
    return count === 1
      ? dict.dashboard.fileOne.replace("{n}", n)
      : dict.dashboard.fileMany.replace("{n}", n)
  }
  if (count === 1) return dict.dashboard.fileOne.replace("{n}", n)
  if (count >= 2 && count <= 4) {
    return dict.dashboard.fileFew.replace("{n}", n)
  }
  return dict.dashboard.fileMany.replace("{n}", n)
}

export function formatCounted(
  count: number,
  locale: Locale,
  one: string,
  few: string,
  many: string,
): string {
  const n = String(count)
  if (locale === "en") {
    return count === 1 ? one.replace("{n}", n) : many.replace("{n}", n)
  }
  if (count === 1) return one.replace("{n}", n)
  if (count >= 2 && count <= 4) return few.replace("{n}", n)
  return many.replace("{n}", n)
}

export function relativeUpdated(
  ts: number,
  locale: Locale,
  dict: Dictionary,
): string {
  const tag =
    locale === "en" ? "en-US" : locale === "cs" ? "cs-CZ" : "sk-SK"
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return dict.dashboard.justNow
  if (mins < 60) {
    return dict.dashboard.minutesAgo.replace("{n}", String(mins))
  }
  const hours = Math.floor(mins / 60)
  if (hours < 24) {
    return dict.dashboard.hoursAgo.replace("{n}", String(hours))
  }
  const days = Math.floor(hours / 24)
  if (days < 7) {
    return dict.dashboard.daysAgo.replace("{n}", String(days))
  }
  return new Date(ts).toLocaleDateString(tag, {
    day: "numeric",
    month: "short",
  })
}

export function designFileName(index: number, dict: Dictionary): string {
  return dict.dashboard.designName.replace("{n}", String(index))
}
