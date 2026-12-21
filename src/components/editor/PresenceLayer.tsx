"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { panToWorld } from "@/lib/collab"
import { useDesignStore } from "@/store/design-store"

export function PresenceLayer({
  fileId,
  viewportRef,
  onSlotChange,
}: {
  fileId: string
  viewportRef: React.RefObject<HTMLDivElement | null>
  onSlotChange?: (slot: "editor" | "spectator") => void
}) {
  const me = useQuery(api.users.me)
  const peers = useQuery(api.presence.list, {
    fileId: fileId as Id<"files">,
  })
  const heartbeat = useMutation(api.presence.heartbeat)
  const leave = useMutation(api.presence.leave)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const zoom = useDesignStore((s) => s.zoom)
  const setPan = useDesignStore((s) => s.setPan)
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const editingTextId = useDesignStore((s) => s.editingTextId)
  const followingPeerId = useDesignStore((s) => s.followingPeerId)
  const setFollowingPeerId = useDesignStore((s) => s.setFollowingPeerId)
  const file = useDesignStore((s) => s.activeFile())
  const activePageId = file?.activePageId ?? null
  const activeBoardId = file?.activeBoardId ?? null
  const [selfId, setSelfId] = useState<string | null>(null)
  const lastSent = useRef(0)
  const cursor = useRef({ x: 0, y: 0 })

  const selectionKey =
    selectedIds.length > 0
      ? selectedIds.join(",")
      : selectedId
        ? selectedId
        : ""

  const buildSelection = () =>
    selectionKey ? selectionKey.split(",").filter(Boolean) : []

  useEffect(() => {
    const el = viewportRef.current
    if (!el || !me) return

    const send = (x: number, y: number) => {
      void heartbeat({
        fileId: fileId as Id<"files">,
        name: me.name || me.username || "You",
        x,
        y,
        selectedIds: buildSelection(),
        activePageId: activePageId ?? undefined,
        activeBoardId: activeBoardId ?? undefined,
        editingTextId: editingTextId ?? null,
      }).then((res) => {
        setSelfId(res.userId)
        onSlotChange?.(res.slot)
      })
    }

    const onMove = (e: PointerEvent) => {
      const now = Date.now()
      if (now - lastSent.current < 80) return
      lastSent.current = now
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left - panX) / zoom
      const y = (e.clientY - rect.top - panY) / zoom
      cursor.current = { x, y }
      send(x, y)
    }

    el.addEventListener("pointermove", onMove)
    const timer = window.setInterval(() => {
      send(cursor.current.x, cursor.current.y)
    }, 8000)
    return () => {
      el.removeEventListener("pointermove", onMove)
      window.clearInterval(timer)
    }
  }, [
    fileId,
    heartbeat,
    me,
    panX,
    panY,
    zoom,
    viewportRef,
    selectionKey,
    activePageId,
    activeBoardId,
    editingTextId,
    onSlotChange,
  ])

  useEffect(() => {
    if (!me) return
    void heartbeat({
      fileId: fileId as Id<"files">,
      name: me.name || me.username || "You",
      x: cursor.current.x,
      y: cursor.current.y,
      selectedIds: buildSelection(),
      activePageId: activePageId ?? undefined,
      activeBoardId: activeBoardId ?? undefined,
      editingTextId: editingTextId ?? null,
    }).then((res) => {
      setSelfId(res.userId)
      onSlotChange?.(res.slot)
    })
  }, [
    selectionKey,
    editingTextId,
    activePageId,
    activeBoardId,
    fileId,
    me,
    heartbeat,
    onSlotChange,
  ])

  useEffect(() => {
    return () => {
      void leave({ fileId: fileId as Id<"files"> })
    }
  }, [fileId, leave])

  const others = (peers ?? []).filter((p) => p.userId !== selfId)

  // Camera follow: keep the followed peer centered.
  useEffect(() => {
    if (!followingPeerId) return
    const peer = others.find((p) => p.userId === followingPeerId)
    const vp = viewportRef.current
    if (!peer || !vp) return
    if (peer.activePageId && activePageId && peer.activePageId !== activePageId) {
      return
    }
    const next = panToWorld({
      x: peer.x,
      y: peer.y,
      zoom,
      viewportW: vp.clientWidth,
      viewportH: vp.clientHeight,
    })
    setPan(next.panX, next.panY)
  }, [followingPeerId, others, zoom, viewportRef, activePageId, setPan])

  useEffect(() => {
    if (!followingPeerId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFollowingPeerId(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [followingPeerId, setFollowingPeerId])

  const followed = others.find((p) => p.userId === followingPeerId)

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {others.map((peer) => {
        const samePage =
          !peer.activePageId ||
          !activePageId ||
          peer.activePageId === activePageId
        if (!samePage) return null
        return (
          <div key={peer.userId}>
            <button
              type="button"
              className="collab-cursor"
              style={{
                left: peer.x * zoom + panX,
                top: peer.y * zoom + panY,
              }}
              title={`Follow ${peer.name}`}
              onClick={() =>
                setFollowingPeerId(
                  followingPeerId === peer.userId ? null : peer.userId,
                )
              }
            >
              <svg
                width="14"
                height="18"
                viewBox="0 0 14 18"
                aria-hidden="true"
              >
                <path
                  d="M1.2 1.1 12.4 8.4c.5.3.3 1-.3 1.1L7.4 10l2.4 5.3c.2.4 0 .9-.4 1.1l-1.3.6c-.4.2-.9 0-1.1-.4L4.6 11.3 1.8 13.6c-.5.4-1.2 0-1.1-.6L.4 1.8c0-.6.6-.9 1.1-.7Z"
                  fill={peer.color}
                  stroke="#121216"
                  strokeWidth="1"
                />
              </svg>
              <span style={{ background: peer.color }}>
                {peer.name}
                {(peer.slot ?? "editor") === "spectator" ? " · view" : ""}
                {peer.editingTextId ? " · typing" : ""}
              </span>
            </button>

            {(peer.selectedIds ?? []).map((shapeId) => {
              const shape = file?.shapes.find((s) => s.id === shapeId)
              if (!shape) return null
              const isTextEdit = peer.editingTextId === shapeId
              return (
                <div
                  key={`${peer.userId}-${shapeId}`}
                  className="absolute rounded-md border-2"
                  style={{
                    left: shape.x * zoom + panX,
                    top: shape.y * zoom + panY,
                    width: shape.w * zoom,
                    height: shape.h * zoom,
                    borderColor: peer.color,
                    borderStyle: isTextEdit ? "solid" : "dashed",
                    boxShadow: isTextEdit
                      ? `0 0 0 1px ${peer.color}55`
                      : undefined,
                  }}
                >
                  <span
                    className="absolute -top-5 left-0 max-w-[140px] truncate rounded px-1.5 py-0.5 text-[9px] font-bold text-[#121216]"
                    style={{ background: peer.color }}
                  >
                    {isTextEdit ? `${peer.name} · typing` : peer.name}
                  </span>
                </div>
              )
            })}
          </div>
        )
      })}

      {followed ? (
        <div className="collab-follow-chip">
          Following {followed.name} · Esc to stop
        </div>
      ) : null}
    </div>
  )
}
