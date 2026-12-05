"use client"

import { useState } from "react"
import { BookCopy, Plus, Trash2 } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"
import type { Shape } from "@/lib/types"

export function LibrariesPanel() {
  const libs = useQuery(api.libraries.list)
  const publish = useMutation(api.libraries.publish)
  const remove = useMutation(api.libraries.remove)
  const file = useDesignStore((s) => s.activeFile())
  const importShapes = useDesignStore((s) => s.importShapes)
  const mutableSelectedIds = useDesignStore((s) => s.mutableSelectedIds)
  const [name, setName] = useState("Shared components")

  return (
    <div className="space-y-4 p-1">
      <p className="text-[11px] text-[var(--muted)]">
        Publish selected masters/components to a library, then insert into any file.
      </p>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-8 flex-1 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
        />
        <button
          type="button"
          onClick={async () => {
            if (!file) return
            const ids = mutableSelectedIds()
            const shapes =
              ids.length > 0
                ? file.shapes.filter(
                    (s) => ids.includes(s.id) || s.componentId,
                  )
                : file.shapes.filter((s) => s.componentId)
            await publish({
              name,
              shapes: structuredClone(shapes),
              tokens: file.tokens ?? [],
            })
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2 text-[10px] font-bold text-[#121216]"
        >
          <Plus className="size-3" />
          Publish
        </button>
      </div>
      <ul className="space-y-2">
        {(libs ?? []).map((lib) => (
          <li
            key={lib.id}
            className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-2"
          >
            <div className="flex items-center gap-2">
              <BookCopy className="size-3.5 text-[var(--accent)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{lib.name}</p>
                <p className="font-mono text-[9px] text-[var(--muted)]">
                  {lib.shapeCount} layers
                </p>
              </div>
              <InsertLibraryButton
                id={lib.id as Id<"libraries">}
                onInsert={(shapes) => importShapes(shapes)}
              />
              {lib.isOwner && (
                <button
                  type="button"
                  onClick={() => void remove({ id: lib.id as Id<"libraries"> })}
                  className="text-[var(--muted)] hover:text-[var(--accent)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function InsertLibraryButton({
  id,
  onInsert,
}: {
  id: Id<"libraries">
  onInsert: (shapes: Omit<Shape, "id">[]) => void
}) {
  const data = useQuery(api.libraries.get, { id })
  return (
    <button
      type="button"
      disabled={!data}
      onClick={() => {
        if (!data) return
        onInsert(
          (data.shapes as Shape[]).map(({ id: _id, ...rest }) => rest),
        )
      }}
      className="rounded border border-[var(--line)] px-1.5 py-0.5 text-[10px]"
    >
      Insert
    </button>
  )
}
