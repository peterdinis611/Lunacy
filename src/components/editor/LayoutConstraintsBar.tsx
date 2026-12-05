"use client"

import { useDesignStore } from "@/store/design-store"

export function LayoutConstraintsBar() {
  const shape = useDesignStore((s) => s.selectedShape())
  const board = useDesignStore((s) => s.activeBoard())
  const setAutoLayout = useDesignStore((s) => s.setAutoLayout)
  const setConstraints = useDesignStore((s) => s.setConstraints)
  const setInstanceOverride = useDesignStore((s) => s.setInstanceOverride)
  const setVariant = useDesignStore((s) => s.setVariant)
  const updateShape = useDesignStore((s) => s.updateShape)

  if (!shape) return null

  const isFrame = shape.type === "frame" || shape.id === board?.id

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 text-[11px]">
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
            </>
          )}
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
  )
}
