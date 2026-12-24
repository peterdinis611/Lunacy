"use client"

import { useState } from "react"
import { Play, Trash2 } from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import type { PrototypeTrigger } from "@/lib/types"

export function PrototypePanel() {
  const file = useDesignStore((s) => s.activeFile())
  const selectedId = useDesignStore((s) => s.selectedId)
  const addPrototypeLink = useDesignStore((s) => s.addPrototypeLink)
  const removePrototypeLink = useDesignStore((s) => s.removePrototypeLink)
  const setPresentMode = useDesignStore((s) => s.setPresentMode)
  const setTool = useDesignStore((s) => s.setTool)
  const tool = useDesignStore((s) => s.tool)
  const links = file?.prototypeLinks ?? []
  const shapes = file?.shapes ?? []
  const [trigger, setTrigger] = useState<PrototypeTrigger>("click")
  const [delayMs, setDelayMs] = useState(800)

  return (
    <div className="space-y-4 p-1">
      <p className="text-[11px] text-[var(--muted)]">
        Link a selected layer to another layer or board. Present follows click, hover, and delay. Prototype tool connects by clicking source, then target on the canvas.
      </p>

      <button
        type="button"
        onClick={() => setPresentMode(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[#121216]"
      >
        <Play className="size-4" />
        Present
      </button>

      <button
        type="button"
        onClick={() => setTool(tool === "prototype" ? "select" : "prototype")}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] py-2 text-xs font-semibold text-[var(--fg)]"
      >
        {tool === "prototype" ? "Stop connecting" : "Connect on canvas"}
      </button>

      {selectedId && (
        <div className="space-y-2">
          <label className="block space-y-1.5">
            <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
              Trigger
            </span>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as PrototypeTrigger)}
              className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
            >
              <option value="click">Click</option>
              <option value="hover">Hover</option>
              <option value="delay">Delay</option>
            </select>
          </label>
          {trigger === "delay" && (
            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
                Delay ms
              </span>
              <input
                type="number"
                min={100}
                value={delayMs}
                onChange={(e) => setDelayMs(Number(e.target.value) || 800)}
                className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
              />
            </label>
          )}
          <label className="block space-y-1.5">
            <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
              Link selection →
            </span>
            <select
              defaultValue=""
              onChange={(e) => {
                const to = e.target.value
                if (!to || !selectedId) return
                addPrototypeLink(selectedId, to, undefined, trigger, delayMs)
                e.target.value = ""
              }}
              className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
            >
              <option value="">Choose target…</option>
              {shapes
                .filter((s) => s.id !== selectedId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.type === "frame" ? `Board · ${s.name}` : s.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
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
                <span className="ml-1 font-mono text-[10px] text-[var(--muted)]">
                  {link.trigger}
                  {link.trigger === "delay" ? ` ${link.delayMs ?? 800}ms` : ""}
                </span>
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
