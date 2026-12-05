"use client"

import { useMemo, useState } from "react"
import { History, RotateCcw, Save, X } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"
import type { Shape } from "@/lib/types"

function diffLayers(current: Shape[], previous: Shape[]) {
  const cur = new Map(current.map((s) => [s.id, s]))
  const prev = new Map(previous.map((s) => [s.id, s]))
  const added: string[] = []
  const removed: string[] = []
  const changed: string[] = []
  for (const [id, shape] of cur) {
    const older = prev.get(id)
    if (!older) added.push(shape.name)
    else if (JSON.stringify(older) !== JSON.stringify(shape)) changed.push(shape.name)
  }
  for (const [id, shape] of prev) {
    if (!cur.has(id)) removed.push(shape.name)
  }
  return { added, removed, changed }
}

export function VersionsPanel({
  fileId,
  open,
  onClose,
  onSaveNamed,
}: {
  fileId: string
  open: boolean
  onClose: () => void
  onSaveNamed: () => void
}) {
  const versions = useQuery(api.versions.list, {
    fileId: fileId as Id<"files">,
  })
  const restore = useMutation(api.versions.restore)
  const recordAudit = useMutation(api.audit.record)
  const me = useQuery(api.users.me)
  const hydrateFile = useDesignStore((s) => s.hydrateFile)
  const file = useDesignStore((s) => s.activeFile())
  const [selectedId, setSelectedId] = useState<Id<"fileVersions"> | null>(null)
  const selected = useQuery(
    api.versions.get,
    selectedId ? { id: selectedId } : "skip",
  )

  const diff = useMemo(() => {
    if (!file || !selected?.shapes) return null
    return diffLayers(file.shapes, selected.shapes as Shape[])
  }, [file, selected])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/40">
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[var(--line-strong)] bg-[var(--panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <History className="size-4 text-[var(--accent)]" />
            <h2 className="font-semibold">Versions</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg hover:bg-[var(--panel-2)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-[var(--line)] p-3">
          <button
            type="button"
            onClick={onSaveNamed}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-sm font-bold text-[#121216]"
          >
            <Save className="size-4" />
            Save version now
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3">
          {(versions ?? []).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedId(v.id as Id<"fileVersions">)}
              className={[
                "w-full rounded-xl border p-3 text-left transition",
                selectedId === v.id
                  ? "border-[var(--accent)] bg-[var(--accent)]/10"
                  : "border-[var(--line)] hover:border-[var(--accent)]/40",
              ].join(" ")}
            >
              <p className="text-sm font-medium">{v.label || "Autosave"}</p>
              <p className="font-mono text-[10px] text-[var(--muted)]">
                {new Date(v.createdAt).toLocaleString()} · {v.shapeCount} layers
              </p>
            </button>
          ))}
          {(versions?.length ?? 0) === 0 && (
            <p className="text-sm text-[var(--muted)]">No versions yet.</p>
          )}
        </div>

        {diff && (
          <div className="border-t border-[var(--line)] p-3 text-xs">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
              Diff vs current
            </p>
            <p>+{diff.added.length} · −{diff.removed.length} · ~{diff.changed.length}</p>
            {diff.added[0] && <p className="text-[var(--accent-2)]">+ {diff.added.slice(0, 4).join(", ")}</p>}
            {diff.removed[0] && <p className="text-[var(--accent)]">− {diff.removed.slice(0, 4).join(", ")}</p>}
            {diff.changed[0] && <p className="text-[var(--warn)]">~ {diff.changed.slice(0, 4).join(", ")}</p>}
            <button
              type="button"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] px-3 py-2 font-medium hover:border-[var(--accent)]"
              onClick={async () => {
                if (!selectedId || !file) return
                const result = await restore({ id: selectedId })
                hydrateFile({
                  id: file.id,
                  name: file.name,
                  updatedAt: Date.now(),
                  shapes: result.shapes as Shape[],
                })
                void recordAudit({
                  fileId: fileId as Id<"files">,
                  action: "version.restore",
                  userName: me?.name || me?.username || "You",
                })
                onClose()
              }}
            >
              <RotateCcw className="size-3.5" />
              Restore this version
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
