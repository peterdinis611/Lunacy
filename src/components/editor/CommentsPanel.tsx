"use client"

import { useState } from "react"
import { MessageSquare, Check, X } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"

export function CommentsPanel({
  fileId,
  open,
  onClose,
}: {
  fileId: string
  open: boolean
  onClose: () => void
}) {
  const me = useQuery(api.users.me)
  const comments = useQuery(api.comments.list, {
    fileId: fileId as Id<"files">,
  })
  const addComment = useMutation(api.comments.add)
  const resolveComment = useMutation(api.comments.resolve)
  const selectedId = useDesignStore((s) => s.selectedId)
  const select = useDesignStore((s) => s.select)
  const file = useDesignStore((s) => s.activeFile())
  const [body, setBody] = useState("")

  if (!open) return null

  const openComments = (comments ?? []).filter((c) => !c.resolvedAt)

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/40">
      <aside className="flex h-full w-full max-w-sm flex-col border-l border-[var(--line-strong)] bg-[var(--panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-4 text-[var(--accent)]" />
            <h2 className="font-semibold">Comments</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg hover:bg-[var(--panel-2)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3">
          {openComments.map((c) => {
            const shapeName =
              file?.shapes.find((s) => s.id === c.shapeId)?.name ?? c.shapeId
            return (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => select(c.shapeId)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    select(c.shapeId)
                  }
                }}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-xs font-medium">{c.authorName}</p>
                  <button
                    type="button"
                    title="Resolve"
                    onClick={(e) => {
                      e.stopPropagation()
                      void resolveComment({ id: c.id as Id<"comments"> })
                    }}
                    className="rounded p-1 text-[var(--muted)] hover:text-[var(--accent-2)]"
                  >
                    <Check className="size-3.5" />
                  </button>
                </div>
                <p className="font-mono text-[10px] text-[var(--muted)]">
                  {shapeName}
                </p>
                <p className="mt-1 text-xs">{c.body}</p>
              </div>
            )
          })}
          {openComments.length === 0 && (
            <p className="text-sm text-[var(--muted)]">No open comments.</p>
          )}
        </div>

        <div className="space-y-2 border-t border-[var(--line)] p-3">
          <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
            {selectedId
              ? `On ${file?.shapes.find((s) => s.id === selectedId)?.name ?? "layer"}`
              : "Select a layer to comment"}
          </p>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="Add a comment… use @name to mention"
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={!body.trim() || !selectedId || !me}
            onClick={async () => {
              if (!selectedId || !me) return
              await addComment({
                fileId: fileId as Id<"files">,
                shapeId: selectedId,
                body,
                authorName: me.name || me.username || "You",
              })
              setBody("")
            }}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[#121216] disabled:opacity-50"
          >
            Post
          </button>
        </div>
      </aside>
    </div>
  )
}
