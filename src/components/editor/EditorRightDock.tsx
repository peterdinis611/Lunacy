"use client"

import { useState } from "react"
import { ChevronRight, Layers, SlidersHorizontal } from "lucide-react"
import { PropertiesPanel } from "./PropertiesPanel"
import { LayersPanel } from "./LayersPanel"

type DockTab = "design" | "layers"

export function EditorRightDock() {
  const [open, setOpen] = useState(true)
  const [tab, setTab] = useState<DockTab>("design")

  if (!open) {
    return (
      <div className="flex h-full w-9 shrink-0 flex-col items-center gap-1 border-l border-[var(--line)] bg-[var(--panel)] py-2">
        <button
          type="button"
          title="Otvoriť inspector"
          onClick={() => setOpen(true)}
          className="grid size-7 place-items-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ChevronRight className="size-3.5 rotate-180" />
        </button>
        <button
          type="button"
          title="Design"
          onClick={() => {
            setTab("design")
            setOpen(true)
          }}
          className="grid size-7 place-items-center rounded-md text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <SlidersHorizontal className="size-3.5" />
        </button>
        <button
          type="button"
          title="Layers"
          onClick={() => {
            setTab("layers")
            setOpen(true)
          }}
          className="grid size-7 place-items-center rounded-md text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <Layers className="size-3.5" />
        </button>
      </div>
    )
  }

  return (
    <aside className="editor-right-dock flex h-full w-[248px] shrink-0 flex-col border-l border-[var(--line)] bg-[var(--panel)]">
      <div className="flex h-9 items-center gap-0.5 border-b border-[var(--line)] px-1.5">
        {(
          [
            ["design", "Design", SlidersHorizontal],
            ["layers", "Layers", Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={[
              "inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md text-[11px] font-semibold transition",
              tab === id
                ? "bg-[var(--panel-2)] text-[var(--fg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)]",
            ].join(" ")}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
        <button
          type="button"
          title="Skryť panel"
          onClick={() => setOpen(false)}
          className="grid size-7 place-items-center rounded-md text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
        >
          <ChevronRight className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "design" ? (
          <PropertiesPanel embedded />
        ) : (
          <LayersPanel embedded />
        )}
      </div>
    </aside>
  )
}
