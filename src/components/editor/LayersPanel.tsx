"use client"

import { Eye, EyeOff, Lock, Trash2, Unlock } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function LayersPanel() {
  const file = useDesignStore((s) => s.activeFile())
  const selectedId = useDesignStore((s) => s.selectedId)
  const select = useDesignStore((s) => s.select)
  const updateShape = useDesignStore((s) => s.updateShape)
  const removeShape = useDesignStore((s) => s.removeShape)
  const toggleExportSlice = useDesignStore((s) => s.toggleExportSlice)

  if (!file) return null
  const layers = [...file.shapes].reverse()

  return (
    <aside className="flex h-full w-[240px] flex-col border-r border-[var(--line)] bg-[var(--panel)]">
      <header className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
          Layers
        </p>
        <span className="font-mono text-[10px] text-[var(--muted)]">
          {file.shapes.length}
        </span>
      </header>
      <ul className="scrollbar-thin flex-1 overflow-auto p-1.5">
        {layers.map((shape) => {
          const active = shape.id === selectedId
          return (
            <li key={shape.id}>
              <div
                className={[
                  "group flex items-center gap-1 rounded-lg px-1.5 py-1",
                  active
                    ? "bg-[var(--accent)]/15 ring-1 ring-[var(--accent)]/40"
                    : "hover:bg-[var(--panel-2)]",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => select(shape.id)}
                  className="min-w-0 flex-1 truncate text-left text-xs font-medium"
                >
                  <span className="mr-1.5 font-mono text-[9px] uppercase text-[var(--muted)]">
                    {shape.type.slice(0, 3)}
                  </span>
                  {shape.name}
                  {shape.componentId && !shape.instanceOf ? (
                    <span className="ml-1 rounded bg-[var(--accent)]/20 px-1 font-mono text-[8px] uppercase text-[var(--accent)]">
                      Component
                    </span>
                  ) : null}
                  {shape.instanceOf ? (
                    <span className="ml-1 rounded bg-[var(--accent-2)]/20 px-1 font-mono text-[8px] uppercase text-[var(--accent-2)]">
                      Instance
                    </span>
                  ) : null}
                  {shape.exportSlice ? (
                    <span className="ml-1 rounded bg-white/10 px-1 font-mono text-[8px] uppercase text-[var(--muted)]">
                      Slice
                    </span>
                  ) : null}
                </button>
                {shape.type !== "frame" ? (
                  <button
                    type="button"
                    title="Toggle export slice"
                    onClick={() => toggleExportSlice(shape.id)}
                    className="rounded px-1 py-0.5 font-mono text-[8px] text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--fg)]"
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
                    <Eye className="size-3.5" />
                  ) : (
                    <EyeOff className="size-3.5" />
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
                    <Lock className="size-3.5" />
                  ) : (
                    <Unlock className="size-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={() => removeShape(shape.id)}
                  className="rounded p-1 text-[var(--muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--accent)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
