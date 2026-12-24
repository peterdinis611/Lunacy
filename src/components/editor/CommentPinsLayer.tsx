"use client"

import { useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"

export function CommentPinsLayer({
  fileId,
  onOpen,
}: {
  fileId: string
  onOpen: () => void
}) {
  const comments = useQuery(api.comments.list, {
    fileId: fileId as Id<"files">,
  })
  const file = useDesignStore((s) => s.activeFile())
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const zoom = useDesignStore((s) => s.zoom)
  const select = useDesignStore((s) => s.select)

  const open = (comments ?? []).filter((c) => !c.resolvedAt)
  if (open.length === 0) return null

  const byShape = new Map<string, typeof open>()
  for (const comment of open) {
    const list = byShape.get(comment.shapeId) ?? []
    list.push(comment)
    byShape.set(comment.shapeId, list)
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-[28] overflow-hidden">
      {[...byShape.entries()].map(([shapeId, list]) => {
        const shape = file?.shapes.find((s) => s.id === shapeId)
        if (!shape) return null
        return (
          <button
            key={shapeId}
            type="button"
            className="comment-pin pointer-events-auto"
            style={{
              left: (shape.x + shape.w) * zoom + panX - 8,
              top: shape.y * zoom + panY - 8,
            }}
            title={`${list.length} comment${list.length === 1 ? "" : "s"} · ${shape.name}`}
            onClick={() => {
              select(shapeId)
              onOpen()
            }}
          >
            {list.length}
          </button>
        )
      })}
    </div>
  )
}
