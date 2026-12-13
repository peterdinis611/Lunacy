"use client"

import { useMemo, useState } from "react"
import { Check, Link2, Users } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { COLLAB } from "@/lib/collab"

/**
 * Room chrome: who's online + quick invite link.
 * Presence cursors stay on PresenceLayer; this is the header control.
 */
export function CollabRoomBar({
  fileId,
  onOpenShare,
}: {
  fileId: string
  onOpenShare: () => void
}) {
  const me = useQuery(api.users.me)
  const peers = useQuery(api.presence.list, {
    fileId: fileId as Id<"files">,
  })
  const shares = useQuery(api.shares.listForFile, {
    fileId: fileId as Id<"files">,
  })
  const createShare = useMutation(api.shares.create)
  const recordAudit = useMutation(api.audit.record)

  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  const others = peers ?? []
  const room = useMemo(() => {
    const self = me
      ? {
          userId: me.id,
          name: me.name || me.username || "You",
          color: "#31efb8",
          slot: "editor" as const,
        }
      : null
    const rest = others.map((p) => ({
      userId: p.userId,
      name: p.name,
      color: p.color,
      slot: (p.slot ?? "editor") as "editor" | "spectator",
    }))
    // Dedupe if self already in peers list.
    const filtered = self
      ? rest.filter((p) => p.userId !== self.userId)
      : rest
    return self ? [self, ...filtered] : filtered
  }, [me, others])

  const count = room.length
  const editors = room.filter((p) => p.slot === "editor").length

  async function copyInviteLink() {
    setBusy(true)
    try {
      let token = shares?.[0]?.token
      if (!token) {
        const created = await createShare({
          fileId: fileId as Id<"files">,
        })
        token = created.token
        await recordAudit({
          fileId: fileId as Id<"files">,
          action: "share.create",
          userName: me?.name || me?.username || "You",
        })
      }
      if (!token) {
        onOpenShare()
        return
      }
      const url = `${window.location.origin}/s/${token}`
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      onOpenShare()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        title={
          count <= 1
            ? "Only you in this room"
            : `${count} people in room · ${editors}/${COLLAB.maxEditors} editors`
        }
        onClick={onOpenShare}
        className="editor-icon-btn inline-flex h-8 items-center gap-1.5 px-2!"
      >
        <span className="flex -space-x-1.5">
          {room.slice(0, 4).map((p) => (
            <span
              key={p.userId}
              title={p.name}
              className="grid size-5 place-items-center rounded-full border border-[var(--ink)] text-[8px] font-bold text-[#121216]"
              style={{
                background: p.color,
                opacity: p.slot === "spectator" ? 0.55 : 1,
              }}
            >
              {p.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
          {room.length === 0 ? (
            <span className="grid size-5 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel-2)] text-[var(--muted)]">
              <Users className="size-2.5" />
            </span>
          ) : null}
        </span>
        <span className="font-mono text-[10px] font-semibold tracking-wide text-[var(--muted)] tabular-nums">
          {count}
        </span>
      </button>

      <button
        type="button"
        disabled={busy}
        title="Copy invite link"
        onClick={() => void copyInviteLink()}
        className="editor-icon-btn inline-flex h-8 items-center gap-1 px-2!"
      >
        {copied ? (
          <Check className="size-3.5 text-[var(--accent-2)]" />
        ) : (
          <Link2 className="size-3.5" />
        )}
        <span className="hidden text-[11px] font-medium sm:inline">
          {copied ? "Copied" : "Invite"}
        </span>
      </button>
    </div>
  )
}
