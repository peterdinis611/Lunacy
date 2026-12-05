"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"

export function PresenceLayer({
  fileId,
  viewportRef,
}: {
  fileId: string
  viewportRef: React.RefObject<HTMLDivElement | null>
}) {
  const me = useQuery(api.users.me)
  const peers = useQuery(api.presence.list, {
    fileId: fileId as Id<"files">,
  })
  const heartbeat = useMutation(api.presence.heartbeat)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const zoom = useDesignStore((s) => s.zoom)
  const [selfId, setSelfId] = useState<string | null>(null)
  const lastSent = useRef(0)

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    const onMove = (e: PointerEvent) => {
      const now = Date.now()
      if (now - lastSent.current < 80) return
      lastSent.current = now
      const rect = el.getBoundingClientRect()
      const x = (e.clientX - rect.left - panX) / zoom
      const y = (e.clientY - rect.top - panY) / zoom
      void heartbeat({
        fileId: fileId as Id<"files">,
        name: me?.name || me?.username || "You",
        x,
        y,
      }).then((res) => setSelfId(res.userId))
    }

    el.addEventListener("pointermove", onMove)
    const timer = window.setInterval(() => {
      void heartbeat({
        fileId: fileId as Id<"files">,
        name: me?.name || me?.username || "You",
        x: 0,
        y: 0,
      })
    }, 8000)
    return () => {
      el.removeEventListener("pointermove", onMove)
      window.clearInterval(timer)
    }
  }, [fileId, heartbeat, me, panX, panY, zoom, viewportRef])

  const others = (peers ?? []).filter((p) => p.userId !== selfId)

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {others.map((peer) => (
        <div
          key={peer.userId}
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
          </span>
        </div>
      ))}
      {others.length > 0 && (
        <div className="absolute top-2 right-2 flex -space-x-1.5">
          {others.slice(0, 5).map((peer) => (
            <span
              key={`av-${peer.userId}`}
              title={peer.name}
              className="grid size-6 place-items-center rounded-full border border-[#121216] text-[9px] font-bold text-[#121216]"
              style={{ background: peer.color }}
            >
              {peer.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
