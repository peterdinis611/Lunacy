"use client"

import { useDesignStore } from "@/store/design-store"

function noodle(
  ax: number,
  ay: number,
  bx: number,
  by: number,
) {
  const dx = Math.max(48, Math.abs(bx - ax) * 0.45)
  return `M${ax} ${ay} C${ax + dx} ${ay} ${bx - dx} ${by} ${bx} ${by}`
}

export function PrototypeLinksLayer({
  protoFrom,
}: {
  protoFrom?: string | null
}) {
  const file = useDesignStore((s) => s.activeFile())
  const tool = useDesignStore((s) => s.tool)
  const sidebarTab = useDesignStore((s) => s.sidebarTab)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const zoom = useDesignStore((s) => s.zoom)
  const select = useDesignStore((s) => s.select)
  const removePrototypeLink = useDesignStore((s) => s.removePrototypeLink)

  const visible = tool === "prototype" || sidebarTab === "prototype"
  if (!visible || !file) return null

  const links = file.prototypeLinks ?? []

  return (
    <div className="pointer-events-none absolute inset-0 z-[27] overflow-hidden">
      <svg className="absolute inset-0 size-full">
        {links.map((link) => {
          const from = file.shapes.find((s) => s.id === link.fromShapeId)
          const to = file.shapes.find((s) => s.id === link.toShapeId)
          if (!from || !to) return null
          const ax = (from.x + from.w) * zoom + panX
          const ay = (from.y + from.h / 2) * zoom + panY
          const bx = to.x * zoom + panX
          const by = (to.y + to.h / 2) * zoom + panY
          const d = noodle(ax, ay, bx, by)
          return (
            <g key={link.id}>
              <path
                d={d}
                fill="none"
                stroke="var(--accent-2)"
                strokeWidth={2}
                opacity={0.9}
              />
              <circle cx={ax} cy={ay} r={4} fill="var(--accent-2)" />
              <circle cx={bx} cy={by} r={4} fill="var(--accent)" />
            </g>
          )
        })}
      </svg>
      {links.map((link) => {
        const from = file.shapes.find((s) => s.id === link.fromShapeId)
        const to = file.shapes.find((s) => s.id === link.toShapeId)
        if (!from || !to) return null
        const mx =
          ((from.x + from.w + to.x) / 2) * zoom + panX
        const my =
          ((from.y + from.h / 2 + to.y + to.h / 2) / 2) * zoom + panY
        return (
          <button
            key={`label-${link.id}`}
            type="button"
            className="prototype-link-chip pointer-events-auto"
            style={{ left: mx, top: my }}
            title={`${link.trigger} · click to select source, double-click to remove`}
            onClick={() => select(link.fromShapeId)}
            onDoubleClick={() => removePrototypeLink(link.id)}
          >
            {link.trigger}
            {link.trigger === "delay" ? ` ${link.delayMs ?? 800}ms` : ""}
          </button>
        )
      })}
      {protoFrom ? (
        <div className="prototype-hint">
          Click a target layer or board
        </div>
      ) : tool === "prototype" ? (
        <div className="prototype-hint">
          Click a source, then a target
        </div>
      ) : null}
    </div>
  )
}
