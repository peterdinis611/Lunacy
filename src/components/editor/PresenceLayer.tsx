"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { COLLAB } from "@/lib/collab"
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
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const activePageId = useDesignStore((s) => s.activePageId)
  const activeBoardId = useDesignStore((s) => s.activeBoardId)
  const editingTextId = useDesignStore((s) => s.editingTextId)
  const file = useDesignStore((s) => s.activeFile())
  const [selfId, setSelfId] = useState<string | null>(null)
  const [limited, setLimited] = useState(false)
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
        setLimited(Boolean(res.limited))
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

  // Re-broadcast when selection / text edit focus changes.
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
      setLimited(Boolean(res.limited))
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

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {others.map((peer) => (
        <div key={peer.userId}>
          <div
            className="absolute"
            style={{
              left: peer.x * zoom + panX,
              top: peer.y * zoom + panY,
              transform: "translate(-2px, -2px)",
            }}
          >
            <div
              className="h-3 w-3 rotate-45 rounded-[2px]"
              style={{ background: peer.color }}
            />
            <span
              className="mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold text-[#121216]"
              style={{ background: peer.color }}
            >
              {peer.name}
              {(peer.slot ?? "editor") === "spectator" ? " · view" : ""}
            </span>
          </div>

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
      ))}

      {limited && (
        <div className="absolute top-2 right-2 rounded bg-[#ffb020] px-2 py-0.5 text-[10px] font-semibold text-[#121216]">
          Soft limit — viewing only ({COLLAB.maxEditors} editors)
        </div>
      )}
    </div>
  )
}
