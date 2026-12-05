"use client"

import { Play, Trash2 } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function PrototypePanel() {
  const file = useDesignStore((s) => s.activeFile())
  const selectedId = useDesignStore((s) => s.selectedId)
  const addPrototypeLink = useDesignStore((s) => s.addPrototypeLink)
  const removePrototypeLink = useDesignStore((s) => s.removePrototypeLink)
  const setPresentMode = useDesignStore((s) => s.setPresentMode)
  const links = file?.prototypeLinks ?? []
  const shapes = (file?.shapes ?? []).filter((s) => s.type !== "frame")

  return (
    <div className="space-y-4 p-1">
      <p className="text-[11px] text-[var(--muted)]">
        Link a selected layer to another layer. Present mode follows click hotspots.
      </p>

      <button
        type="button"
        onClick={() => setPresentMode(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[#121216]"
      >
        <Play className="size-4" />
        Present
      </button>

      {selectedId && (
        <label className="block space-y-1.5">
          <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
            Link selection →
          </span>
          <select
            defaultValue=""
            onChange={(e) => {
              const to = e.target.value
              if (!to || !selectedId) return
              addPrototypeLink(selectedId, to)
              e.target.value = ""
            }}
            className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
          >
            <option value="">Choose target…</option>
            {shapes
              .filter((s) => s.id !== selectedId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
      )}

      <ul className="space-y-2">
        {links.map((link) => {
          const from = file?.shapes.find((s) => s.id === link.fromShapeId)?.name
          const to = file?.shapes.find((s) => s.id === link.toShapeId)?.name
          return (
            <li
              key={link.id}
              className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-xs"
            >
              <span className="min-w-0 flex-1 truncate">
                {from} → {to}
              </span>
              <button
                type="button"
                onClick={() => removePrototypeLink(link.id)}
                className="text-[var(--muted)] hover:text-[var(--accent)]"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          )
        })}
        {links.length === 0 && (
          <p className="text-xs text-[var(--muted)]">No hotspots yet.</p>
        )}
      </ul>
    </div>
  )
}
