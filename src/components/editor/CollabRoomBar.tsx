"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Check, Link2, LocateFixed, Users } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { COLLAB, panToWorld } from "@/lib/collab"
import { useDesignStore } from "@/store/design-store"

type RoomPerson = {
  userId: string
  name: string
  color: string
  slot: "editor" | "spectator"
  x: number
  y: number
  selectedIds: string[]
  editingTextId: string | null
  self?: boolean
}

/**
 * Room chrome: who's online, follow a peer, jump to selection, invite.
 */
export function CollabRoomBar({
  fileId,
  onOpenShare,
  viewportRef,
}: {
  fileId: string
  onOpenShare: () => void
  viewportRef?: React.RefObject<HTMLDivElement | null>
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
  const followingPeerId = useDesignStore((s) => s.followingPeerId)
  const setFollowingPeerId = useDesignStore((s) => s.setFollowingPeerId)
  const selectMany = useDesignStore((s) => s.selectMany)
  const setPan = useDesignStore((s) => s.setPan)
  const zoom = useDesignStore((s) => s.zoom)

  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)

  const others = peers ?? []
  const room = useMemo<RoomPerson[]>(() => {
    const self = me
      ? {
          userId: me.id,
          name: me.name || me.username || "You",
          color: "#31efb8",
          slot: "editor" as const,
          x: 0,
          y: 0,
          selectedIds: [] as string[],
          editingTextId: null,
          self: true,
        }
      : null
    const rest = others.map((p) => ({
      userId: p.userId,
      name: p.name,
      color: p.color,
      slot: (p.slot ?? "editor") as "editor" | "spectator",
      x: p.x,
      y: p.y,
      selectedIds: p.selectedIds ?? [],
      editingTextId: p.editingTextId ?? null,
    }))
    const filtered = self
      ? rest.filter((p) => p.userId !== self.userId)
      : rest
    return self ? [self, ...filtered] : filtered
  }, [me, others])

  const count = room.length
  const editors = room.filter((p) => p.slot === "editor").length

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDoc)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  function jumpToPeer(person: RoomPerson) {
    const vp = viewportRef?.current
    if (!vp) return
    const next = panToWorld({
      x: person.x,
      y: person.y,
      zoom,
      viewportW: vp.clientWidth,
      viewportH: vp.clientHeight,
    })
    setPan(next.panX, next.panY)
    if (person.selectedIds.length) selectMany(person.selectedIds)
  }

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
    <div ref={rootRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        title={
          count <= 1
            ? "Only you in this room"
            : `${count} people in room · ${editors}/${COLLAB.maxEditors} editors`
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="editor-icon-btn is-chip"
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
        className="editor-icon-btn is-chip"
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

      {open ? (
        <div className="collab-room-pop" role="dialog" aria-label="People in this room">
          <div className="collab-room-pop-head">
            <div>
              <strong>In this room</strong>
              <small>
                {editors}/{COLLAB.maxEditors} editors
                {count - editors > 0 ? ` · ${count - editors} viewing` : ""}
              </small>
            </div>
            <button
              type="button"
              className="collab-room-share"
              onClick={() => {
                setOpen(false)
                onOpenShare()
              }}
            >
              Share settings
            </button>
          </div>

          <ul className="collab-room-list">
            {room.map((person) => {
              const following = followingPeerId === person.userId
              return (
                <li key={person.userId} className="collab-room-row">
                  <span
                    className="collab-room-avatar"
                    style={{ background: person.color }}
                  >
                    {person.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="collab-room-meta">
                    <strong>
                      {person.name}
                      {person.self ? " (you)" : ""}
                    </strong>
                    <small>
                      {person.slot === "spectator"
                        ? "Viewing"
                        : person.editingTextId
                          ? "Typing"
                          : "Editing"}
                      {person.selectedIds.length
                        ? ` · ${person.selectedIds.length} selected`
                        : ""}
                    </small>
                  </span>
                  {!person.self ? (
                    <span className="collab-room-actions">
                      <button
                        type="button"
                        title="Jump to cursor"
                        onClick={() => jumpToPeer(person)}
                      >
                        <LocateFixed className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        className={following ? "is-on" : ""}
                        onClick={() =>
                          setFollowingPeerId(following ? null : person.userId)
                        }
                      >
                        {following ? "Following" : "Follow"}
                      </button>
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
