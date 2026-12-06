"use client"

import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react"

type Options = {
  storageKey: string
  defaultWidth: number
  minWidth?: number
  maxWidth?: number
  /** left panel grows to the right; right panel grows to the left */
  edge: "left" | "right"
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function readStored(key: string, fallback: number) {
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const n = Number(raw)
    return Number.isFinite(n) ? n : fallback
  } catch {
    return fallback
  }
}

export function useResizablePanel({
  storageKey,
  defaultWidth,
  minWidth = 220,
  maxWidth = 520,
  edge,
}: Options) {
  const [width, setWidth] = useState(defaultWidth)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    setWidth(clamp(readStored(storageKey, defaultWidth), minWidth, maxWidth))
  }, [storageKey, defaultWidth, minWidth, maxWidth])

  const persist = useCallback(
    (next: number) => {
      const w = clamp(next, minWidth, maxWidth)
      setWidth(w)
      try {
        window.localStorage.setItem(storageKey, String(w))
      } catch {
        /* ignore */
      }
    },
    [storageKey, minWidth, maxWidth],
  )

  const reset = useCallback(() => {
    persist(defaultWidth)
  }, [persist, defaultWidth])

  const onResizePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      e.preventDefault()
      e.stopPropagation()
      const startX = e.clientX
      const startW = width
      const target = e.currentTarget
      target.setPointerCapture?.(e.pointerId)
      setDragging(true)

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX
        const next = edge === "left" ? startW + dx : startW - dx
        setWidth(clamp(next, minWidth, maxWidth))
      }

      const onUp = (ev: PointerEvent) => {
        target.releasePointerCapture?.(ev.pointerId)
        setDragging(false)
        const dx = ev.clientX - startX
        const next = edge === "left" ? startW + dx : startW - dx
        persist(next)
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerup", onUp)
        window.removeEventListener("pointercancel", onUp)
      }

      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
      window.addEventListener("pointercancel", onUp)
    },
    [width, edge, minWidth, maxWidth, persist],
  )

  const setTo = useCallback(
    (next: number) => {
      persist(next)
    },
    [persist],
  )

  return {
    width,
    dragging,
    reset,
    setTo,
    onResizePointerDown,
    style: { width } as const,
  }
}
