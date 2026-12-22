"use client"

import { useDesignStore } from "@/store/design-store"
import type { Shape } from "@/lib/types"

export function PathEditHandles({
  shape,
  zoom,
}: {
  shape: Shape
  zoom: number
}) {
  const updatePathPoint = useDesignStore((s) => s.updatePathPoint)
  if (shape.type !== "path" || !shape.pathPoints?.length) return null

  const size = 8 / zoom

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {shape.pathPoints.map((point, index) => {
        const x = shape.x + point.x
        const y = shape.y + point.y
        return (
          <div key={`${shape.id}-${index}`}>
            {point.cx != null && point.cy != null && (
              <>
                <div
                  className="absolute bg-[var(--accent-2)]"
                  style={{
                    left: x,
                    top: y,
                    width: Math.hypot(point.cx - point.x, point.cy - point.y),
                    height: 1 / zoom,
                    transform: `rotate(${Math.atan2(point.cy - point.y, point.cx - point.x)}rad)`,
                    transformOrigin: "0 50%",
                  }}
                />
                <button
                  type="button"
                  aria-label={`Curve handle ${index + 1}`}
                  className="pointer-events-auto absolute rounded-full border border-[var(--accent-2)] bg-[var(--ink)]"
                  style={{
                    left: shape.x + point.cx - size / 2,
                    top: shape.y + point.cy - size / 2,
                    width: size,
                    height: size,
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    const startX = e.clientX
                    const startY = e.clientY
                    const ox = point.cx ?? point.x
                    const oy = point.cy ?? point.y
                    const move = (ev: PointerEvent) => {
                      updatePathPoint(shape.id, index, {
                        x: point.x,
                        y: point.y,
                        cx: ox + (ev.clientX - startX) / zoom,
                        cy: oy + (ev.clientY - startY) / zoom,
                        kind: "curve",
                      })
                    }
                    const up = () => {
                      window.removeEventListener("pointermove", move)
                      window.removeEventListener("pointerup", up)
                    }
                    window.addEventListener("pointermove", move)
                    window.addEventListener("pointerup", up)
                  }}
                />
              </>
            )}
            <button
              type="button"
              aria-label={`Path point ${index + 1}`}
              className="pointer-events-auto absolute rounded-sm border border-white bg-[var(--accent)]"
              style={{
                left: x - size / 2,
                top: y - size / 2,
                width: size,
                height: size,
              }}
              onDoubleClick={(e) => {
                e.stopPropagation()
                updatePathPoint(shape.id, index, {
                  x: point.x,
                  y: point.y,
                  cx: point.cx ?? point.x + 16,
                  cy: point.cy ?? point.y - 16,
                  cx2: point.cx2 ?? point.x + 16,
                  cy2: point.cy2 ?? point.y + 16,
                  kind: point.kind === "curve" ? "line" : "curve",
                })
              }}
              onPointerDown={(e) => {
                e.stopPropagation()
                const startX = e.clientX
                const startY = e.clientY
                const ox = point.x
                const oy = point.y
                const move = (ev: PointerEvent) => {
                  const nx = ox + (ev.clientX - startX) / zoom
                  const ny = oy + (ev.clientY - startY) / zoom
                  updatePathPoint(shape.id, index, {
                    ...point,
                    x: nx,
                    y: ny,
                    cx: point.cx != null ? point.cx + (nx - ox) : point.cx,
                    cy: point.cy != null ? point.cy + (ny - oy) : point.cy,
                    cx2: point.cx2 != null ? point.cx2 + (nx - ox) : point.cx2,
                    cy2: point.cy2 != null ? point.cy2 + (ny - oy) : point.cy2,
                  })
                }
                const up = () => {
                  window.removeEventListener("pointermove", move)
                  window.removeEventListener("pointerup", up)
                }
                window.addEventListener("pointermove", move)
                window.addEventListener("pointerup", up)
              }}
            />
          </div>
        )
      })}
    </div>
  )
}
