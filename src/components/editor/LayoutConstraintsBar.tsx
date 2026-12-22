"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function LayoutConstraintsBar() {
  const [open, setOpen] = useState(false)
  const shape = useDesignStore((s) => s.selectedShape())
  const board = useDesignStore((s) => s.activeBoard())
  const setAutoLayout = useDesignStore((s) => s.setAutoLayout)
  const setConstraints = useDesignStore((s) => s.setConstraints)
  const setInstanceOverride = useDesignStore((s) => s.setInstanceOverride)
  const setVariant = useDesignStore((s) => s.setVariant)
  const updateShape = useDesignStore((s) => s.updateShape)
  const reflowAutoLayout = useDesignStore((s) => s.reflowAutoLayout)

  if (!shape) return null

  const isFrame = shape.type === "frame" || shape.id === board?.id

  return (
    <div className="border-b border-[var(--line)] bg-[var(--panel)]">
      <div className="flex h-8 items-center px-3">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-6 items-center gap-1.5 rounded-md px-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
          aria-expanded={open}
        >
          {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          Layout
        </button>
      </div>
      {open ? (
    <div className="flex flex-wrap items-center gap-2 px-3 pb-2 text-[11px]">
      {isFrame && (
        <>
          <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
            Auto-layout
          </span>
          <select
            value={shape.layout?.mode ?? "none"}
            onChange={(e) =>
              setAutoLayout(shape.id, {
                mode: e.target.value as "none" | "horizontal" | "vertical",
              })
            }
            className="h-7 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
          >
            <option value="none">None</option>
            <option value="vertical">Vertical</option>
            <option value="horizontal">Horizontal</option>
          </select>
          {shape.layout && shape.layout.mode !== "none" && (
            <>
              <label className="flex items-center gap-1">
                Gap
                <input
                  type="number"
                  value={shape.layout.gap}
                  onChange={(e) =>
                    setAutoLayout(shape.id, { gap: Number(e.target.value) || 0 })
                  }
                  className="h-7 w-14 rounded border border-[var(--line)] bg-[var(--ink)] px-1"
                />
              </label>
              <label className="flex items-center gap-1">
                Pad
                <input
                  type="number"
                  value={shape.layout.padding}
                  onChange={(e) =>
                    setAutoLayout(shape.id, {
                      padding: Number(e.target.value) || 0,
                    })
                  }
                  className="h-7 w-14 rounded border border-[var(--line)] bg-[var(--ink)] px-1"
                />
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={Boolean(shape.layout.wrap)}
                  onChange={(e) =>
                    setAutoLayout(shape.id, { wrap: e.target.checked })
                  }
                />
                Wrap
              </label>
              <select
                value={shape.layout.primarySizing ?? "fixed"}
                onChange={(e) =>
                  setAutoLayout(shape.id, {
                    primarySizing: e.target.value as "fixed" | "hug" | "fill",
                  })
                }
                className="h-7 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
                title="Primary sizing"
              >
                <option value="fixed">Fixed</option>
                <option value="hug">Hug</option>
              </select>
              <select
                value={shape.layout.counterSizing ?? "fixed"}
                onChange={(e) =>
                  setAutoLayout(shape.id, {
                    counterSizing: e.target.value as "fixed" | "hug" | "fill",
                  })
                }
                className="h-7 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
                title="Counter sizing"
              >
                <option value="fixed">Fixed</option>
                <option value="hug">Hug</option>
              </select>
            </>
          )}
        </>
      )}

      {!isFrame && (
        <>
          <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
            Size
          </span>
          <select
            value={shape.layoutSizing?.w ?? "fixed"}
            onChange={(e) => {
              updateShape(
                shape.id,
                {
                  layoutSizing: {
                    ...(shape.layoutSizing ?? {}),
                    w: e.target.value as "fixed" | "hug" | "fill",
                  },
                },
                true,
              )
              reflowAutoLayout()
            }}
            className="h-7 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
          >
            <option value="fixed">W fixed</option>
            <option value="fill">W fill</option>
          </select>
          <select
            value={shape.layoutSizing?.h ?? "fixed"}
            onChange={(e) => {
              updateShape(
                shape.id,
                {
                  layoutSizing: {
                    ...(shape.layoutSizing ?? {}),
                    h: e.target.value as "fixed" | "hug" | "fill",
                  },
                },
                true,
              )
              reflowAutoLayout()
            }}
            className="h-7 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
          >
            <option value="fixed">H fixed</option>
            <option value="fill">H fill</option>
          </select>
          <input
            type="number"
            placeholder="min W"
            value={shape.sizeLimits?.minW ?? ""}
            onChange={(e) =>
              updateShape(
                shape.id,
                {
                  sizeLimits: {
                    ...(shape.sizeLimits ?? {}),
                    minW: e.target.value ? Number(e.target.value) : undefined,
                  },
                },
                true,
              )
            }
            className="h-7 w-14 rounded border border-[var(--line)] bg-[var(--ink)] px-1"
          />
        </>
      )}

      {!isFrame && (
        <>
          <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
            Constraints
          </span>
          {(
            [
              ["left", "L"],
              ["right", "R"],
              ["top", "T"],
              ["bottom", "B"],
              ["centerX", "CX"],
              ["centerY", "CY"],
            ] as const
          ).map(([key, label]) => {
            const on = Boolean(shape.constraints?.[key])
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setConstraints(shape.id, {
                    ...(shape.constraints ?? {}),
                    [key]: !on,
                  })
                }
                className={[
                  "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                  on
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "border-[var(--line)] text-[var(--muted)]",
                ].join(" ")}
              >
                {label}
              </button>
            )
          })}
        </>
      )}

      {(shape.componentId || shape.instanceOf) && (
        <>
          <span className="ml-2 font-mono text-[9px] uppercase text-[var(--muted)]">
            Variant
          </span>
          <input
            value={shape.variant ?? ""}
            placeholder="primary/md"
            onChange={(e) => setVariant(shape.id, e.target.value)}
            className="h-7 w-28 rounded border border-[var(--line)] bg-[var(--ink)] px-1.5"
          />
        </>
      )}

      {shape.instanceOf && (
        <>
          <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
            Override fill
          </span>
          <input
            type="color"
            value={shape.fill.startsWith("#") ? shape.fill.slice(0, 7) : "#ff3270"}
            onChange={(e) =>
              setInstanceOverride(shape.id, { fill: e.target.value })
            }
            className="size-7 cursor-pointer rounded border-0 bg-transparent"
          />
          <button
            type="button"
            onClick={() =>
              updateShape(
                shape.id,
                { overrides: undefined },
                true,
              )
            }
            className="rounded border border-[var(--line)] px-1.5 py-0.5 text-[10px]"
          >
            Reset overrides
          </button>
        </>
      )}
    </div>
      ) : null}
    </div>
  )
}
