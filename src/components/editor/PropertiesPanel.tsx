"use client"

import { useDesignStore } from "@/store/design-store"
import { fontDisplayName } from "@/lib/google-fonts"

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="grid gap-1">
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  )
}

const inputClass =
  "h-7 w-full rounded-md border border-[var(--line)] bg-[var(--ink)] px-2 text-[11px] text-[var(--fg)] outline-none focus:border-[var(--accent)]/50"

export function PropertiesPanel({ embedded = false }: { embedded?: boolean }) {
  const shape = useDesignStore((s) => s.selectedShape())
  const board = useDesignStore((s) => s.activeBoard())
  const updateShape = useDesignStore((s) => s.updateShape)
  const bringForward = useDesignStore((s) => s.bringForward)
  const sendBackward = useDesignStore((s) => s.sendBackward)
  const setBoardBackground = useDesignStore((s) => s.setBoardBackground)
  const resizeBoard = useDesignStore((s) => s.resizeBoard)

  const shell = embedded
    ? "flex h-full min-h-0 flex-col"
    : "flex h-full w-[248px] flex-col border-l border-[var(--line)] bg-[var(--panel)]"

  if (!shape) {
    return (
      <div className={shell}>
        {!embedded && (
          <header className="border-b border-[var(--line)] px-3 py-2">
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              Design
            </p>
          </header>
        )}
        <div className="scrollbar-thin flex-1 space-y-3 overflow-auto p-3">
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            Select a layer on the canvas. Adjust position, fill, and typography here without jumping to the left panel.
          </p>
          {board && (
            <div className="space-y-2 rounded-lg border border-[var(--line)] bg-[var(--ink)] p-2.5">
              <p className="font-mono text-[9px] uppercase tracking-wide text-[var(--muted)]">
                Canvas
              </p>
              <Field label="Background">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      board.fill.startsWith("#")
                        ? board.fill.slice(0, 7)
                        : "#ffffff"
                    }
                    onChange={(e) =>
                      setBoardBackground(e.target.value, undefined)
                    }
                    className="size-7 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <input
                    className={inputClass}
                    value={board.fill}
                    onChange={(e) =>
                      setBoardBackground(e.target.value, undefined)
                    }
                  />
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-1.5">
                <Field label="W">
                  <input
                    type="number"
                    className={inputClass}
                    value={Math.round(board.w)}
                    onChange={(e) =>
                      resizeBoard(Number(e.target.value), board.h)
                    }
                  />
                </Field>
                <Field label="H">
                  <input
                    type="number"
                    className={inputClass}
                    value={Math.round(board.h)}
                    onChange={(e) =>
                      resizeBoard(board.w, Number(e.target.value))
                    }
                  />
                </Field>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={shell}>
      {!embedded && (
        <header className="border-b border-[var(--line)] px-3 py-2">
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Design
          </p>
        </header>
      )}
      <div className="border-b border-[var(--line)] px-3 py-2">
        <input
          value={shape.name}
          onChange={(e) => updateShape(shape.id, { name: e.target.value })}
          className="w-full bg-transparent text-[13px] font-semibold outline-none"
        />
        <p className="font-mono text-[9px] uppercase text-[var(--muted)]">
          {shape.type}
        </p>
      </div>

      <div className="scrollbar-thin flex-1 space-y-3 overflow-auto p-3">
        <div className="grid grid-cols-2 gap-1.5">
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
              onChange={(e) =>
                updateShape(shape.id, { fill: e.target.value, gradient: undefined })
              }
              className="size-7 cursor-pointer rounded border border-[var(--line)] bg-transparent"
            />
            <input
              className={inputClass}
              value={shape.fill}
              onChange={(e) =>
                updateShape(shape.id, { fill: e.target.value, gradient: undefined })
              }
            />
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-1.5">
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
              type="number"
              min={0}
              max={1}
              step={0.05}
              className={inputClass}
              value={shape.opacity}
              onChange={(e) =>
                updateShape(shape.id, { opacity: Number(e.target.value) })
              }
            />
          </Field>
        </div>

        {shape.type === "text" && (
          <>
            <Field label="Text">
              <textarea
                className={`${inputClass} min-h-[64px] resize-y py-1.5`}
                value={shape.text ?? ""}
                onChange={(e) =>
                  updateShape(shape.id, { text: e.target.value })
                }
              />
            </Field>
            <Field label="Font">
              <input
                className={inputClass}
                readOnly
                value={fontDisplayName(shape.fontFamily)}
                style={{ fontFamily: shape.fontFamily ?? "var(--font-outfit), sans-serif" }}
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

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => bringForward(shape.id)}
            className="flex-1 rounded-md border border-[var(--line)] px-2 py-1.5 text-[10px] font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
          >
            Forward
          </button>
          <button
            type="button"
            onClick={() => sendBackward(shape.id)}
            className="flex-1 rounded-md border border-[var(--line)] px-2 py-1.5 text-[10px] font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
          >
            Backward
          </button>
        </div>
      </div>
    </div>
  )
}
