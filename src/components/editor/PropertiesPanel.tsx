"use client"

import { useDesignStore } from "@/store/design-store"

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="grid gap-1">
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  )
}

const inputClass =
  "w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 py-1.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"

export function PropertiesPanel() {
  const shape = useDesignStore((s) => s.selectedShape())
  const updateShape = useDesignStore((s) => s.updateShape)
  const bringForward = useDesignStore((s) => s.bringForward)
  const sendBackward = useDesignStore((s) => s.sendBackward)

  if (!shape) {
    return (
      <aside className="flex h-full w-[260px] flex-col border-l border-[var(--line)] bg-[var(--panel)]">
        <header className="border-b border-[var(--line)] px-3 py-2.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
            Design
          </p>
        </header>
        <p className="p-4 text-xs leading-relaxed text-[var(--muted)]">
          Vyber tvar na plátne alebo pridaj Board / Rect / Ellipse / Text z
          toolbaru. SVG-first vektorový editor priamo v prehliadači.
        </p>
      </aside>
    )
  }

  return (
    <aside className="flex h-full w-[260px] flex-col border-l border-[var(--line)] bg-[var(--panel)]">
      <header className="border-b border-[var(--line)] px-3 py-2.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
          Design
        </p>
        <input
          value={shape.name}
          onChange={(e) => updateShape(shape.id, { name: e.target.value })}
          className="mt-1 w-full bg-transparent text-sm font-semibold outline-none"
        />
      </header>

      <div className="scrollbar-thin flex-1 space-y-4 overflow-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          <Field label="X">
            <input
              type="number"
              className={inputClass}
              value={Math.round(shape.x)}
              onChange={(e) =>
                updateShape(shape.id, { x: Number(e.target.value) })
              }
            />
          </Field>
          <Field label="Y">
            <input
              type="number"
              className={inputClass}
              value={Math.round(shape.y)}
              onChange={(e) =>
                updateShape(shape.id, { y: Number(e.target.value) })
              }
            />
          </Field>
          <Field label="W">
            <input
              type="number"
              className={inputClass}
              value={Math.round(shape.w)}
              onChange={(e) =>
                updateShape(shape.id, { w: Number(e.target.value) })
              }
            />
          </Field>
          <Field label="H">
            <input
              type="number"
              className={inputClass}
              value={Math.round(shape.h)}
              onChange={(e) =>
                updateShape(shape.id, { h: Number(e.target.value) })
              }
            />
          </Field>
        </div>

        <Field label="Fill">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={
                shape.fill === "transparent" ? "#000000" : shape.fill.slice(0, 7)
              }
              onChange={(e) => updateShape(shape.id, { fill: e.target.value })}
              className="size-8 cursor-pointer rounded border border-[var(--line)] bg-transparent"
            />
            <input
              className={inputClass}
              value={shape.fill}
              onChange={(e) => updateShape(shape.id, { fill: e.target.value })}
            />
          </div>
        </Field>

        <Field label="Radius">
          <input
            type="number"
            className={inputClass}
            value={shape.radius}
            onChange={(e) =>
              updateShape(shape.id, { radius: Number(e.target.value) })
            }
          />
        </Field>

        <Field label="Opacity">
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={shape.opacity}
            onChange={(e) =>
              updateShape(shape.id, { opacity: Number(e.target.value) })
            }
            className="w-full accent-[var(--accent)]"
          />
        </Field>

        {shape.type === "text" && (
          <>
            <Field label="Text">
              <textarea
                className={`${inputClass} min-h-[72px] resize-y`}
                value={shape.text ?? ""}
                onChange={(e) =>
                  updateShape(shape.id, { text: e.target.value })
                }
              />
            </Field>
            <Field label="Font size">
              <input
                type="number"
                className={inputClass}
                value={shape.fontSize ?? 16}
                onChange={(e) =>
                  updateShape(shape.id, { fontSize: Number(e.target.value) })
                }
              />
            </Field>
          </>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => bringForward(shape.id)}
            className="flex-1 rounded-lg border border-[var(--line)] px-2 py-1.5 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
          >
            Forward
          </button>
          <button
            type="button"
            onClick={() => sendBackward(shape.id)}
            className="flex-1 rounded-lg border border-[var(--line)] px-2 py-1.5 text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
          >
            Backward
          </button>
        </div>
      </div>
    </aside>
  )
}
