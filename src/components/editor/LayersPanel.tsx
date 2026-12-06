"use client"

import { Eye, EyeOff, Lock, Trash2, Unlock } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function LayersPanel({ embedded = false }: { embedded?: boolean }) {
  const file = useDesignStore((s) => s.activeFile())
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const select = useDesignStore((s) => s.select)
  const updateShape = useDesignStore((s) => s.updateShape)
  const removeShape = useDesignStore((s) => s.removeShape)
  const toggleExportSlice = useDesignStore((s) => s.toggleExportSlice)

  if (!file) return null
  const layers = [...file.shapes].reverse()

  const shell = embedded
    ? "flex h-full min-h-0 flex-col"
    : "flex h-full w-[248px] flex-col border-r border-[var(--line)] bg-[var(--panel)]"

  return (
    <div className={shell}>
      {!embedded && (
        <header className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2">
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Layers
          </p>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {file.shapes.length}
          </span>
        </header>
      )}
      {embedded && (
        <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-1.5">
          <p className="font-mono text-[9px] uppercase tracking-wide text-[var(--muted)]">
            {file.shapes.length} layers
          </p>
        </div>
      )}
      <ul className="scrollbar-thin flex-1 overflow-auto p-1">
        {layers.map((shape) => {
          const active =
            shape.id === selectedId || selectedIds.includes(shape.id)
          return (
            <li key={shape.id}>
              <div
                className={[
                  "group flex items-center gap-0.5 rounded-md px-1 py-0.5",
                  active
                    ? "bg-[var(--accent)]/15 ring-1 ring-[var(--accent)]/35"
                    : "hover:bg-[var(--panel-2)]",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => select(shape.id)}
                  className="min-w-0 flex-1 truncate py-1 text-left text-[11px] font-medium"
                >
                  <span className="mr-1 font-mono text-[8px] uppercase text-[var(--muted)]">
                    {shape.type.slice(0, 3)}
                  </span>
                  {shape.name}
                </button>
                {shape.type !== "frame" ? (
                  <button
                    type="button"
                    title="Export slice"
                    onClick={() => toggleExportSlice(shape.id)}
                    className={[
                      "rounded px-1 py-0.5 font-mono text-[7px]",
                      shape.exportSlice
                        ? "text-[var(--accent)]"
                        : "text-[var(--muted)] opacity-0 group-hover:opacity-100",
                    ].join(" ")}
                  >
                    EXP
                  </button>
                ) : null}
                <button
                  type="button"
                  title="Visibility"
                  onClick={() =>
                    updateShape(shape.id, { visible: !(shape.visible ?? true) })
                  }
                  className="rounded p-1 text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--fg)]"
                >
                  {(shape.visible ?? true) ? (
                    <Eye className="size-3" />
                  ) : (
                    <EyeOff className="size-3" />
                  )}
                </button>
                <button
                  type="button"
                  title="Lock"
                  onClick={() =>
                    updateShape(shape.id, { locked: !shape.locked })
                  }
                  className="rounded p-1 text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--fg)]"
                >
                  {shape.locked ? (
                    <Lock className="size-3" />
                  ) : (
                    <Unlock className="size-3" />
                  )}
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => removeShape(shape.id)}
                  className="rounded p-1 text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--accent)]"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
