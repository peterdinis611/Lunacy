"use client"

import { useEffect } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"

export function ShapeLocksLayer({ fileId }: { fileId: string }) {
  const locks = useQuery(api.locks.list, { fileId: fileId as Id<"files"> })
  const claim = useMutation(api.locks.claim)
  const heartbeat = useMutation(api.locks.heartbeat)
  const release = useMutation(api.locks.release)
  const me = useQuery(api.users.me)
  const selectedId = useDesignStore((s) => s.selectedId)
  const file = useDesignStore((s) => s.activeFile())
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)

  useEffect(() => {
    if (!selectedId || !me) return
    void claim({
      fileId: fileId as Id<"files">,
      shapeId: selectedId,
      userName: me.name || me.username || "You",
    })
    const timer = window.setInterval(() => {
      void heartbeat({
        fileId: fileId as Id<"files">,
        shapeId: selectedId,
      })
    }, 5000)
    return () => {
      window.clearInterval(timer)
      void release({
        fileId: fileId as Id<"files">,
        shapeId: selectedId,
      })
    }
  }, [selectedId, fileId, me, claim, heartbeat, release])

  const mine = me?.id
  const others = (locks ?? []).filter((l) => l.userId !== mine)

  return (
    <div className="pointer-events-none absolute inset-0 z-25">
      {others.map((lock) => {
        const shape = file?.shapes.find((s) => s.id === lock.shapeId)
        if (!shape) return null
        return (
          <div
            key={lock.shapeId}
            className="absolute rounded-md border-2 border-dashed"
            style={{
              left: shape.x * zoom + panX,
              top: shape.y * zoom + panY,
              width: shape.w * zoom,
              height: shape.h * zoom,
              borderColor: "#38bdf8",
            }}
          >
            <span className="absolute -top-5 left-0 rounded bg-[#38bdf8] px-1.5 py-0.5 text-[9px] font-bold text-[#121216]">
              {lock.userName}
            </span>
          </div>
        )
      })}
    </div>
  )
}
