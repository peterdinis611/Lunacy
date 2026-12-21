"use client"

import { useEffect, useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { COLLAB } from "@/lib/collab"
import { useDesignStore } from "@/store/design-store"

/**
 * Soft locks + overlay: claims are advisory. Contested shapes show a warn
 * chip; remote edits are never hard-blocked. Text edit claims the shape
 * for the duration of editingTextId (CRDT text later).
 */
export function ShapeLocksLayer({ fileId }: { fileId: string }) {
  const locks = useQuery(api.locks.list, { fileId: fileId as Id<"files"> })
  const peers = useQuery(api.presence.list, {
    fileId: fileId as Id<"files">,
  })
  const claim = useMutation(api.locks.claim)
  const heartbeat = useMutation(api.locks.heartbeat)
  const release = useMutation(api.locks.release)
  const me = useQuery(api.users.me)
  const selectedId = useDesignStore((s) => s.selectedId)
  const editingTextId = useDesignStore((s) => s.editingTextId)
  const file = useDesignStore((s) => s.activeFile())
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const [warn, setWarn] = useState<string | null>(null)

  const focusId =
    COLLAB.textEditLock && editingTextId ? editingTextId : selectedId

  useEffect(() => {
    if (!focusId || !me) return
    let alive = true
    void claim({
      fileId: fileId as Id<"files">,
      shapeId: focusId,
      userName: me.name || me.username || "You",
    }).then((res) => {
      if (!alive) return
      if (res.contested) {
        setWarn(`${res.contested.holder} was editing — soft lock`)
        window.setTimeout(() => setWarn(null), 3200)
      }
    })
    const timer = window.setInterval(() => {
      void heartbeat({
        fileId: fileId as Id<"files">,
        shapeId: focusId,
      })
    }, 5000)
    return () => {
      alive = false
      window.clearInterval(timer)
      if (!editingTextId || editingTextId !== focusId) {
        void release({
          fileId: fileId as Id<"files">,
          shapeId: focusId,
        })
      }
    }
  }, [focusId, editingTextId, fileId, me, claim, heartbeat, release])

  useEffect(() => {
    if (!editingTextId) return
    return () => {
      void release({
        fileId: fileId as Id<"files">,
        shapeId: editingTextId,
      })
    }
  }, [editingTextId, fileId, release])

  const mine = me?.id
  const peerById = useMemo(() => {
    const map = new Map<string, { color: string; selectedIds: string[] }>()
    for (const p of peers ?? []) {
      map.set(p.userId, {
        color: p.color,
        selectedIds: p.selectedIds ?? [],
      })
    }
    return map
  }, [peers])

  const others = (locks ?? []).filter((l) => l.userId !== mine)

  return (
    <div className="pointer-events-none absolute inset-0 z-25">
      {others.map((lock) => {
        const shape = file?.shapes.find((s) => s.id === lock.shapeId)
        if (!shape) return null
        const peer = peerById.get(lock.userId)
        // Presence already outlines selected shapes — skip a second box.
        if (peer?.selectedIds.includes(lock.shapeId)) return null
        const color = peer?.color ?? "#38bdf8"
        return (
          <div
            key={lock.shapeId}
            className="absolute rounded-md border-2 border-dashed"
            style={{
              left: shape.x * zoom + panX,
              top: shape.y * zoom + panY,
              width: shape.w * zoom,
              height: shape.h * zoom,
              borderColor: color,
            }}
          >
            <span
              className="absolute -top-5 left-0 rounded px-1.5 py-0.5 text-[9px] font-bold text-[#121216]"
              style={{ background: color }}
            >
              {lock.userName} · editing
            </span>
          </div>
        )
      })}
      {warn && (
        <div className="collab-follow-chip is-warn">{warn}</div>
      )}
    </div>
  )
}
