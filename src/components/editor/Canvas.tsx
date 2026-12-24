"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Copy, Lock, RotateCw, Trash2, Unlock } from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import {
  arrowPoints,
  diamondPoints,
  heartPath,
  hexagonPoints,
  starPoints,
  trianglePoints,
} from "@/lib/export-board"
import type { Shape } from "@/lib/types"
import { distanceBetween } from "@/lib/path-geometry"
import { cameraWorldRect, cullShapes } from "@/lib/scene-graph"
import { shapesOnPage } from "@/lib/pages"
import { PathEditHandles } from "./PathEditHandles"
import { safeImageHref } from "@/lib/safe-url"

function shapeFilters(shape: Shape) {
  return [
    shape.shadow ? "drop-shadow(0 12px 20px rgba(0,0,0,0.45))" : "",
    shape.glow ? "drop-shadow(0 0 14px rgba(255,50,112,0.65))" : "",
    shape.blur ? `blur(${shape.blur}px)` : "",
    (shape.brightness ?? 100) !== 100 ? `brightness(${(shape.brightness ?? 100) / 100})` : "",
    (shape.contrast ?? 100) !== 100 ? `contrast(${(shape.contrast ?? 100) / 100})` : "",
    (shape.saturate ?? 100) !== 100 ? `saturate(${(shape.saturate ?? 100) / 100})` : "",
  ]
    .filter(Boolean)
    .join(" ")
}

function polygonShape(
  points: string,
  shape: Shape,
  kind: "polygon" | "path" = "polygon",
) {
  const filter = shapeFilters(shape)

  return (
    <svg
      viewBox={`0 0 ${Math.max(1, shape.w)} ${Math.max(1, shape.h)}`}
      className="size-full overflow-visible"
      style={{ filter: filter || undefined }}
    >
      {kind === "path" ? (
        <path
          d={points}
          fill={shape.fill}
          stroke={shape.strokeWidth > 0 ? shape.stroke : "none"}
          strokeWidth={shape.strokeWidth}
        />
      ) : (
        <polygon
          points={points}
          fill={shape.fill}
          stroke={shape.strokeWidth > 0 ? shape.stroke : "none"}
          strokeWidth={shape.strokeWidth}
        />
      )}
    </svg>
  )
}

type HandleDir = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w"

const HANDLES: { dir: HandleDir; style: React.CSSProperties; cursor: string }[] = [
  { dir: "nw", style: { top: -5, left: -5 }, cursor: "nwse-resize" },
  { dir: "n", style: { top: -5, left: "50%", transform: "translateX(-50%)" }, cursor: "ns-resize" },
  { dir: "ne", style: { top: -5, right: -5 }, cursor: "nesw-resize" },
  { dir: "e", style: { top: "50%", right: -5, transform: "translateY(-50%)" }, cursor: "ew-resize" },
  { dir: "se", style: { bottom: -5, right: -5 }, cursor: "nwse-resize" },
  { dir: "s", style: { bottom: -5, left: "50%", transform: "translateX(-50%)" }, cursor: "ns-resize" },
  { dir: "sw", style: { bottom: -5, left: -5 }, cursor: "nesw-resize" },
  { dir: "w", style: { top: "50%", left: -5, transform: "translateY(-50%)" }, cursor: "ew-resize" },
]

function ShapeContent({
  shape,
  editing,
  onChangeText,
  onFinishEdit,
}: {
  shape: Shape
  editing: boolean
  onChangeText: (text: string) => void
  onFinishEdit: () => void
}) {
  const shadowCss = [
    shape.shadow ? "0 18px 42px -12px rgba(0, 0, 0, 0.55)" : "",
    shape.glow ? "0 0 28px rgba(255, 50, 112, 0.55)" : "",
  ]
    .filter(Boolean)
    .join(", ")
  const filterCss = shapeFilters(shape) || undefined

  if (shape.type === "frame") {
    const bg = shape.gradient || shape.fill || "#ffffff"
    return (
      <div
        className="h-full w-full"
        style={{
          background: bg,
          backgroundColor: shape.fill || "#ffffff",
          border:
            shape.strokeWidth > 0 && shape.stroke !== "transparent"
              ? `${shape.strokeWidth}px solid ${shape.stroke}`
              : "1px solid rgba(255,255,255,0.08)",
          boxShadow:
            "0 24px 64px -20px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255,255,255,0.06)",
        }}
      />
    )
  }

  if (shape.type === "ellipse") {
    return (
      <div
        className="size-full rounded-full"
        style={{
          background: shape.gradient ?? shape.fill,
          border:
            shape.strokeWidth > 0 && shape.stroke !== "transparent"
              ? `${shape.strokeWidth}px solid ${shape.stroke}`
              : undefined,
          boxShadow: shadowCss || undefined,
          filter: filterCss,
        }}
      />
    )
  }

  if (shape.type === "path") {
    const d = shape.pathData || "M0 0"
    return (
      <svg
        className="size-full overflow-visible"
        viewBox={`0 0 ${Math.max(1, shape.w)} ${Math.max(1, shape.h)}`}
        preserveAspectRatio="none"
      >
        <path
          d={d}
          fill={shape.gradient ? "url(#g)" : shape.fill}
          fillRule={shape.booleanFillRule ?? "nonzero"}
          stroke={shape.stroke !== "transparent" ? shape.stroke : undefined}
          strokeWidth={shape.strokeWidth || undefined}
          style={{ filter: filterCss, opacity: shape.opacity }}
        />
      </svg>
    )
  }

  if (shape.type === "triangle") {
    return polygonShape(trianglePoints(shape.w, shape.h), shape)
  }

  if (shape.type === "star") {
    return polygonShape(starPoints(shape.w, shape.h), shape)
  }

  if (shape.type === "hexagon") {
    return polygonShape(hexagonPoints(shape.w, shape.h), shape)
  }

  if (shape.type === "diamond") {
    return polygonShape(diamondPoints(shape.w, shape.h), shape)
  }

  if (shape.type === "arrow") {
    return polygonShape(arrowPoints(shape.w, shape.h), shape)
  }

  if (shape.type === "heart") {
    return polygonShape(heartPath(shape.w, shape.h), shape, "path")
  }

  if (shape.type === "line") {
    const color = shape.stroke && shape.stroke !== "transparent" ? shape.stroke : shape.fill
    return (
      <div className="flex size-full items-center">
        <div
          className="w-full rounded-full"
          style={{
            height: Math.max(2, shape.strokeWidth || shape.h),
            backgroundColor: color,
          }}
        />
      </div>
    )
  }

  if (shape.type === "image") {
    return (
      <div
        className="size-full overflow-hidden"
        style={{
          borderRadius: shape.radius,
          border:
            shape.strokeWidth > 0 && shape.stroke !== "transparent"
              ? `${shape.strokeWidth}px solid ${shape.stroke}`
              : undefined,
          boxShadow: shadowCss || undefined,
          filter: filterCss,
        }}
      >
        {safeImageHref(shape.src) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeImageHref(shape.src)!}
            alt={shape.name}
            draggable={false}
            className="pointer-events-none size-full object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center bg-[var(--panel-2)] text-xs text-[var(--muted)]">
            Image
          </div>
        )}
      </div>
    )
  }

  if (shape.type === "text") {
    const textStyle: React.CSSProperties = {
      color: shape.fill === "transparent" ? "#f4f4f7" : shape.fill,
      fontSize: shape.fontSize ?? 28,
      fontFamily: shape.fontFamily ?? "var(--font-outfit), sans-serif",
      fontWeight: shape.fontWeight ?? 600,
      fontStyle: shape.fontStyle ?? "normal",
      textAlign: shape.textAlign ?? "left",
      letterSpacing: shape.letterSpacing ? `${shape.letterSpacing}px` : undefined,
      lineHeight: shape.lineHeight ?? 1.2,
      textShadow: shape.shadow
        ? "0 8px 24px rgba(0,0,0,0.45)"
        : shape.glow
          ? "0 0 18px rgba(255,50,112,0.7)"
          : undefined,
      filter: filterCss,
    }

    if (editing) {
      return (
        <textarea
          autoFocus
          value={shape.text ?? ""}
          onChange={(e) => onChangeText(e.target.value)}
          onBlur={onFinishEdit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation()
              onFinishEdit()
            }
          }}
          onPointerDown={(e) => e.stopPropagation()}
          style={textStyle}
          className="size-full resize-none bg-transparent p-1 outline-none"
        />
      )
    }

    return (
      <div
        style={textStyle}
        className="size-full overflow-hidden p-1 whitespace-pre-wrap break-words select-none"
      >
        {shape.text}
      </div>
    )
  }

  return (
    <div
      className="size-full"
      style={{
        borderRadius: shape.radius,
        background: shape.gradient ?? shape.fill,
        boxShadow: shadowCss || undefined,
        filter: filterCss,
        border:
          shape.strokeWidth > 0 && shape.stroke !== "transparent"
            ? `${shape.strokeWidth}px solid ${shape.stroke}`
            : undefined,
      }}
    />
  )
}

export function Canvas({
  viewportRef,
  readOnly = false,
  protoFrom,
  onProtoFromChange,
}: {
  viewportRef: React.RefObject<HTMLDivElement | null>
  /** Viewer / spectator — pan & zoom only, no shape edits. */
  readOnly?: boolean
  protoFrom?: string | null
  onProtoFromChange?: (id: string | null) => void
}) {
  const file = useDesignStore((s) => s.activeFile())
  const board = useDesignStore((s) => s.activeBoard())
  const setActiveBoard = useDesignStore((s) => s.setActiveBoard)
  const pageShapes = useMemo(
    () => (file ? shapesOnPage(file) : []),
    [file],
  )
  const boards = useMemo(
    () => pageShapes.filter((s) => s.type === "frame"),
    [pageShapes],
  )
  const previewMode = useDesignStore((s) => s.previewMode)
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const editingTextId = useDesignStore((s) => s.editingTextId)
  const select = useDesignStore((s) => s.select)
  const toggleSelect = useDesignStore((s) => s.toggleSelect)
  const selectMany = useDesignStore((s) => s.selectMany)
  const setEditingTextId = useDesignStore((s) => s.setEditingTextId)
  const tool = useDesignStore((s) => s.tool)
  const setTool = useDesignStore((s) => s.setTool)
  const zoom = useDesignStore((s) => s.zoom)
  const setZoom = useDesignStore((s) => s.setZoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const setPan = useDesignStore((s) => s.setPan)
  const visibleShapes = useMemo(() => {
    if (!file) return [] as Shape[]
    const vp = viewportRef.current
    const keep = new Set<string>([
      ...selectedIds,
      ...(selectedId ? [selectedId] : []),
      ...(board ? [board.id] : []),
    ])
    if (!vp || vp.clientWidth === 0) return pageShapes
    const world = cameraWorldRect(
      panX,
      panY,
      zoom,
      vp.clientWidth,
      vp.clientHeight,
    )
    return cullShapes(pageShapes, world, { pad: 120, keepIds: keep })
  }, [
    file,
    pageShapes,
    panX,
    panY,
    zoom,
    selectedIds,
    selectedId,
    board,
    viewportRef,
  ])
  const snapToGuides = useDesignStore((s) => s.snapToGuides)
  const showGrid = useDesignStore((s) => s.showGrid)
  const snapshotHistory = useDesignStore((s) => s.snapshotHistory)
  const updateShape = useDesignStore((s) => s.updateShape)
  const moveSelected = useDesignStore((s) => s.moveSelected)
  const duplicateShape = useDesignStore((s) => s.duplicateShape)
  const removeSelected = useDesignStore((s) => s.removeSelected)

  const [guides, setGuides] = useState<{ cx?: number; cy?: number }>({})
  const [rotatingAngle, setRotatingAngle] = useState<number | null>(null)
  const [spaceDown, setSpaceDown] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const [liveCamera, setLiveCamera] = useState(false)
  const [marquee, setMarquee] = useState<{
    x: number
    y: number
    w: number
    h: number
  } | null>(null)
  useEffect(() => {
    if (tool !== "prototype") onProtoFromChange?.(null)
  }, [tool, onProtoFromChange])
  const cameraIdleRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const bumpLiveCamera = useCallback(() => {
    setLiveCamera(true)
    if (cameraIdleRef.current) clearTimeout(cameraIdleRef.current)
    cameraIdleRef.current = setTimeout(() => setLiveCamera(false), 140)
  }, [])

  useEffect(() => {
    return () => {
      if (cameraIdleRef.current) clearTimeout(cameraIdleRef.current)
    }
  }, [])

  const drag = useRef<{
    id: string
    ox: number
    oy: number
    sx: number
    sy: number
    sw: number
    sh: number
    multi: boolean
    lastDx: number
    lastDy: number
  } | null>(null)

  const marqueeDrag = useRef<{
    ox: number
    oy: number
    wx: number
    wy: number
  } | null>(null)

  const resize = useRef<{
    id: string
    dir: HandleDir
    ox: number
    oy: number
    sx: number
    sy: number
    sw: number
    sh: number
  } | null>(null)

  const rotate = useRef<{
    id: string
    cx: number
    cy: number
    startAngle: number
    initialRot: number
  } | null>(null)

  const panDrag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !editingTextId) {
        const tag = (e.target as HTMLElement)?.tagName
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return
        e.preventDefault()
        setSpaceDown(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false)
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
    }
  }, [editingTextId])

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      bumpLiveCamera()
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const delta = -e.deltaY * 0.0025
        setZoom(zoom + delta)
      } else {
        setPan(panX - e.deltaX, panY - e.deltaY)
        useDesignStore.getState().setFollowingPeerId(null)
      }
    },
    [zoom, setZoom, panX, panY, setPan, bumpLiveCamera]
  )

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = viewportRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return {
        x: (clientX - rect.left - panX) / zoom,
        y: (clientY - rect.top - panY) / zoom,
      }
    },
    [panX, panY, zoom, viewportRef],
  )

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (tool === "hand" || spaceDown || e.button === 1 || readOnly) {
        panDrag.current = {
          x: e.clientX,
          y: e.clientY,
          px: panX,
          py: panY,
        }
        setIsPanning(true)
        ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
        return
      }
      const world = clientToWorld(e.clientX, e.clientY)
      if (tool === "pen" && !previewMode) {
        useDesignStore.getState().addPathPoint(world.x, world.y, e.detail === 2)
        return
      }
      if (tool === "inspect") {
        return
      }
      if (tool === "prototype") {
        onProtoFromChange?.(null)
        return
      }
      if (tool !== "select" || previewMode) {
        select(null)
        return
      }
      marqueeDrag.current = {
        ox: e.clientX,
        oy: e.clientY,
        wx: world.x,
        wy: world.y,
      }
      setMarquee({ x: world.x, y: world.y, w: 0, h: 0 })
      if (!e.shiftKey && !e.metaKey && !e.ctrlKey) select(null)
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    },
    [tool, spaceDown, panX, panY, select, previewMode, clientToWorld, readOnly, onProtoFromChange],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (panDrag.current) {
        const d = panDrag.current
        setPan(d.px + (e.clientX - d.x), d.py + (e.clientY - d.y))
        useDesignStore.getState().setFollowingPeerId(null)
        return
      }

      if (rotate.current) {
        const r = rotate.current
        const currentAngle = (Math.atan2(e.clientY - r.cy, e.clientX - r.cx) * 180) / Math.PI
        let next = Math.round(r.initialRot + (currentAngle - r.startAngle))
        if (e.shiftKey) next = Math.round(next / 15) * 15
        next = ((next % 360) + 360) % 360
        setRotatingAngle(next)
        updateShape(r.id, { rotation: next })
        return
      }

      if (resize.current) {
        const r = resize.current
        const dx = (e.clientX - r.ox) / zoom
        const dy = (e.clientY - r.oy) / zoom
        let x = r.sx
        let y = r.sy
        let w = r.sw
        let h = r.sh

        if (r.dir.includes("e")) w = Math.max(20, r.sw + dx)
        if (r.dir.includes("s")) h = Math.max(12, r.sh + dy)
        if (r.dir.includes("w")) {
          w = Math.max(20, r.sw - dx)
          x = r.sx + (r.sw - w)
        }
        if (r.dir.includes("n")) {
          h = Math.max(12, r.sh - dy)
          y = r.sy + (r.sh - h)
        }
        updateShape(r.id, {
          x: Math.round(x),
          y: Math.round(y),
          w: Math.round(w),
          h: Math.round(h),
        })
        return
      }

      if (marqueeDrag.current) {
        const m = marqueeDrag.current
        const world = clientToWorld(e.clientX, e.clientY)
        const x = Math.min(m.wx, world.x)
        const y = Math.min(m.wy, world.y)
        const w = Math.abs(world.x - m.wx)
        const h = Math.abs(world.y - m.wy)
        setMarquee({ x, y, w, h })
        return
      }

      if (!drag.current) return
      const d = drag.current
      let nextX = d.sx + (e.clientX - d.ox) / zoom
      let nextY = d.sy + (e.clientY - d.oy) / zoom
      let dx = nextX - d.sx
      let dy = nextY - d.sy

      const activeGuides: { cx?: number; cy?: number } = {}
      if (snapToGuides && board && d.id !== board.id && !d.multi) {
        const boardCx = board.x + board.w / 2
        const boardCy = board.y + board.h / 2
        const shapeCx = nextX + d.sw / 2
        const shapeCy = nextY + d.sh / 2
        if (Math.abs(shapeCx - boardCx) < 7) {
          nextX = boardCx - d.sw / 2
          dx = nextX - d.sx
          activeGuides.cx = boardCx
        }
        if (Math.abs(shapeCy - boardCy) < 7) {
          nextY = boardCy - d.sh / 2
          dy = nextY - d.sy
          activeGuides.cy = boardCy
        }
      }
      setGuides(activeGuides)
      if (d.multi) {
        moveSelected(dx - d.lastDx, dy - d.lastDy)
        d.lastDx = dx
        d.lastDy = dy
      } else {
        updateShape(d.id, { x: Math.round(nextX), y: Math.round(nextY) })
      }
    },
    [setPan, updateShape, moveSelected, zoom, snapToGuides, board, clientToWorld],
  )

  const onPointerUp = useCallback(() => {
    if (marqueeDrag.current && marquee && file) {
      const threshold = 4
      if (marquee.w > threshold || marquee.h > threshold) {
        const hits = shapesOnPage(file)
          .filter((s) => s.type !== "frame" && s.visible !== false)
          .filter((s) => {
            const sx2 = s.x + s.w
            const sy2 = s.y + s.h
            const mx2 = marquee.x + marquee.w
            const my2 = marquee.y + marquee.h
            return s.x < mx2 && sx2 > marquee.x && s.y < my2 && sy2 > marquee.y
          })
          .map((s) => s.id)
        selectMany(hits)
      }
    }
    drag.current = null
    resize.current = null
    rotate.current = null
    panDrag.current = null
    marqueeDrag.current = null
    setMarquee(null)
    setIsPanning(false)
    setGuides({})
    setRotatingAngle(null)
  }, [marquee, file, selectMany])

  if (!file) return null

  const selectedShape = file.shapes.find((s) => s.id === selectedId) ?? null
  const multiSelected = selectedIds.length > 1
  const selectionBounds = (() => {
    const shapes = file.shapes.filter((s) => selectedIds.includes(s.id))
    if (shapes.length < 2) return null
    const minX = Math.min(...shapes.map((s) => s.x))
    const minY = Math.min(...shapes.map((s) => s.y))
    const maxX = Math.max(...shapes.map((s) => s.x + s.w))
    const maxY = Math.max(...shapes.map((s) => s.y + s.h))
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
  })()

  return (
    <div
      ref={viewportRef}
      className="canvas-grid relative h-full w-full overflow-hidden select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onWheel={onWheel}
      style={{
        cursor:
          tool === "eyedropper" || tool === "prototype"
            ? "crosshair"
            : tool === "hand" || spaceDown
              ? isPanning
                ? "grabbing"
                : "grab"
              : "default",
      }}
    >
      <div
        className={[
          "canvas-world absolute origin-top-left",
          liveCamera || isPanning ? "is-live" : "",
        ].join(" ")}
        style={{
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
        }}
      >
        {/* Board titles & dimensions above each artboard */}
        {boards.map((b) => {
          const isActive = b.id === board?.id
          return (
            <div
              key={`label-${b.id}`}
              className={[
                "canvas-board-label absolute flex items-center justify-between font-mono text-[11px]",
                isActive ? "is-active text-[var(--fg)]" : "text-[var(--muted)]",
              ].join(" ")}
              style={{
                left: b.x,
                top: b.y - 24,
                width: b.w,
              }}
              onPointerDown={(e) => {
                if (tool === "hand" || spaceDown || e.button === 1) return
                e.stopPropagation()
                setActiveBoard(b.id)
                select(null)
              }}
            >
              <span>{b.name}</span>
              <span>
                {Math.round(b.w)} × {Math.round(b.h)}
              </span>
            </div>
          )
        })}

        {board && showGrid && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: board.x,
              top: board.y,
              width: board.w,
              height: board.h,
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
              zIndex: 2,
              mixBlendMode: "overlay",
            }}
          />
        )}

        {marquee && (
          <div
            className="pointer-events-none absolute z-40 border border-[var(--accent)] bg-[var(--accent)]/15"
            style={{
              left: marquee.x,
              top: marquee.y,
              width: marquee.w,
              height: marquee.h,
            }}
          />
        )}

        {selectionBounds && !previewMode && (
          <div
            className="pointer-events-none absolute z-20 ring-2 ring-[var(--accent)]/70"
            style={{
              left: selectionBounds.x,
              top: selectionBounds.y,
              width: selectionBounds.w,
              height: selectionBounds.h,
            }}
          />
        )}

        {visibleShapes.map((shape) => {
          if (shape.visible === false) return null
          if (shape.isMask) return null
          const activeBp = file.activeBreakpoint
          if (
            activeBp &&
            shape.type === "frame" &&
            shape.breakpoint &&
            shape.breakpoint !== activeBp
          ) {
            return null
          }
          const isSelected =
            shape.id === selectedId || selectedIds.includes(shape.id)
          const isPrimary = shape.id === selectedId
          const isEditing = shape.id === editingTextId
          const isFrame = shape.type === "frame"
          const isActiveBoard = isFrame && shape.id === board?.id
          const mask = shape.maskId
            ? pageShapes.find((s) => s.id === shape.maskId)
            : null
          const clipPath = mask
            ? `path('${(mask.pathData || `M0 0H${mask.w}V${mask.h}H0Z`).replace(/'/g, "")}')`
            : undefined

          return (
            <div
              key={shape.id}
              className={
                isFrame
                  ? isActiveBoard
                    ? "canvas-board-active"
                    : "canvas-board-idle"
                  : undefined
              }
              onPointerDown={(e) => {
                if (tool === "hand" || spaceDown || e.button === 1) return
                if (tool === "pen") return
                e.stopPropagation()
                marqueeDrag.current = null
                setMarquee(null)
                if (tool === "prototype" && !previewMode && !readOnly) {
                  if (!protoFrom) {
                    onProtoFromChange?.(shape.id)
                    select(shape.id)
                    return
                  }
                  if (protoFrom !== shape.id) {
                    useDesignStore
                      .getState()
                      .addPrototypeLink(protoFrom, shape.id)
                    onProtoFromChange?.(null)
                    select(shape.id)
                  }
                  return
                }
                if (tool === "eyedropper") {
                  const color =
                    shape.type === "line"
                      ? shape.stroke !== "transparent"
                        ? shape.stroke
                        : shape.fill
                      : shape.fill
                  const current = useDesignStore.getState().selectedShape()
                  if (current && current.type !== "frame" && current.id !== shape.id) {
                    updateShape(
                      current.id,
                      current.type === "line"
                        ? { fill: color, stroke: color }
                        : { fill: color, gradient: undefined },
                      true,
                    )
                  } else if (board) {
                    useDesignStore
                      .getState()
                      .setBoardBackground(
                        color.startsWith("#") ? color : board.fill,
                        undefined,
                      )
                  }
                  setTool("select")
                  return
                }
                if (isFrame) {
                  setActiveBoard(shape.id)
                  select(null)
                  return
                }
                if (isEditing) return
                const containingBoard = boards.find(
                  (b) =>
                    shape.x >= b.x &&
                    shape.y >= b.y &&
                    shape.x + shape.w <= b.x + b.w + 1 &&
                    shape.y + shape.h <= b.y + b.h + 1,
                )
                if (containingBoard && containingBoard.id !== board?.id) {
                  setActiveBoard(containingBoard.id)
                }
                const additive = e.shiftKey || e.metaKey || e.ctrlKey
                if (additive) {
                  toggleSelect(shape.id)
                  return
                }
                const alreadyInSelection = selectedIds.includes(shape.id)
                if (!alreadyInSelection) select(shape.id)
                if (shape.locked) return
                const idsAfter = useDesignStore.getState().selectedIds
                snapshotHistory()
                drag.current = {
                  id: shape.id,
                  ox: e.clientX,
                  oy: e.clientY,
                  sx: shape.x,
                  sy: shape.y,
                  sw: shape.w,
                  sh: shape.h,
                  multi: idsAfter.length > 1,
                  lastDx: 0,
                  lastDy: 0,
                }
              }}
              onDoubleClick={(e) => {
                if (shape.type === "text" && !shape.locked) {
                  e.stopPropagation()
                  snapshotHistory()
                  select(shape.id)
                  setEditingTextId(shape.id)
                }
              }}
              style={{
                position: "absolute",
                left: shape.x,
                top: shape.y,
                width: shape.w,
                height: shape.h,
                opacity: shape.opacity,
                clipPath:
                  mask && !mask.pathData
                    ? `inset(${Math.max(0, shape.y - mask.y)}px ${Math.max(0, mask.x + mask.w - (shape.x + shape.w))}px ${Math.max(0, mask.y + mask.h - (shape.y + shape.h))}px ${Math.max(0, shape.x - mask.x)}px)`
                    : clipPath,
                WebkitClipPath:
                  mask && !mask.pathData
                    ? `inset(${Math.max(0, shape.y - mask.y)}px ${Math.max(0, mask.x + mask.w - (shape.x + shape.w))}px ${Math.max(0, mask.y + mask.h - (shape.y + shape.h))}px ${Math.max(0, shape.x - mask.x)}px)`
                    : clipPath,
                mixBlendMode: (shape.blendMode ?? "normal") as React.CSSProperties["mixBlendMode"],
                transform: [
                  shape.rotation ? `rotate(${shape.rotation}deg)` : "",
                  shape.flipX ? "scaleX(-1)" : "",
                  shape.flipY ? "scaleY(-1)" : "",
                ]
                  .filter(Boolean)
                  .join(" ") || undefined,
                transformOrigin: "center center",
                cursor:
                  tool === "eyedropper" || tool === "pen"
                    ? "crosshair"
                    : tool === "inspect"
                      ? "help"
                      : isFrame
                        ? "default"
                        : shape.locked
                          ? "not-allowed"
                          : isEditing
                            ? "text"
                            : "move",
              }}
            >
              <div
                className={
                  isFrame ? "h-full w-full" : "canvas-shape-enter"
                }
              >
                <ShapeContent
                  shape={shape}
                  editing={isEditing}
                  onChangeText={(text) => updateShape(shape.id, { text })}
                  onFinishEdit={() => setEditingTextId(null)}
                />
              </div>

              {/* Canva Selection Frame + 8 Resize Handles + Rotate Handle */}
              {isSelected && !isFrame && !previewMode && (
                <div
                  className="pointer-events-none absolute -inset-[1px] ring-2 ring-[var(--accent)]"
                  style={{ borderRadius: shape.type === "ellipse" ? 0 : 2 }}
                >
                  {!shape.locked && !isEditing && isPrimary && !multiSelected && (
                    <>
                      {HANDLES.map((h) => (
                        <div
                          key={h.dir}
                          onPointerDown={(e) => {
                            e.stopPropagation()
                            snapshotHistory()
                            resize.current = {
                              id: shape.id,
                              dir: h.dir,
                              ox: e.clientX,
                              oy: e.clientY,
                              sx: shape.x,
                              sy: shape.y,
                              sw: shape.w,
                              sh: shape.h,
                            }
                          }}
                          style={{ ...h.style, cursor: h.cursor }}
                          className="pointer-events-auto absolute size-2.5 rounded-full border-[1.5px] border-[var(--accent)] bg-white shadow"
                        />
                      ))}

                      {/* Rotate handle below element */}
                      <div className="pointer-events-none absolute left-1/2 -bottom-9 flex -translate-x-1/2 flex-col items-center">
                        <div className="h-3 w-px bg-[var(--accent)]" />
                        <button
                          type="button"
                          title="Rotate (Shift = 15° steps)"
                          onPointerDown={(e) => {
                            e.stopPropagation()
                            snapshotHistory()
                            const rect = (
                              e.currentTarget.parentElement?.parentElement?.parentElement
                            )?.getBoundingClientRect()
                            if (!rect) return
                            const cx = rect.left + rect.width / 2
                            const cy = rect.top + rect.height / 2
                            const startAngle =
                              (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
                            rotate.current = {
                              id: shape.id,
                              cx,
                              cy,
                              startAngle,
                              initialRot: shape.rotation ?? 0,
                            }
                          }}
                          className="pointer-events-auto grid size-6 cursor-grab place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--fg)] shadow-lg transition hover:border-[var(--accent)] hover:text-[var(--accent)] active:cursor-grabbing"
                        >
                          <RotateCw className="size-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {selectedShape?.type === "path" && !previewMode && (
          <PathEditHandles shape={selectedShape} zoom={zoom} />
        )}

        {/* Floating Canva Mini Action Bar above selected element */}
        {selectedShape && selectedShape.type !== "frame" && !editingTextId && !previewMode && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              left: selectedShape.x + selectedShape.w / 2,
              top: selectedShape.y - 46,
              transform: `translateX(-50%) scale(${1 / zoom})`,
              transformOrigin: "bottom center",
            }}
            className="z-30 flex items-center gap-0.5 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)]/95 p-1 shadow-2xl backdrop-blur"
          >
            <button
              type="button"
              title="Duplicate (⌘D)"
              onClick={() => duplicateShape(selectedShape.id)}
              className="inline-flex size-7 items-center justify-center rounded-lg text-[var(--fg)] transition hover:bg-[var(--panel-2)]"
            >
              <Copy className="size-3.5" />
            </button>
            <button
              type="button"
              title={selectedShape.locked ? "Unlock" : "Lock"}
              onClick={() =>
                updateShape(selectedShape.id, { locked: !selectedShape.locked }, true)
              }
              className={[
                "inline-flex size-7 items-center justify-center rounded-lg transition hover:bg-[var(--panel-2)]",
                selectedShape.locked ? "text-[var(--warn)]" : "text-[var(--fg)]",
              ].join(" ")}
            >
              {selectedShape.locked ? (
                <Lock className="size-3.5" />
              ) : (
                <Unlock className="size-3.5" />
              )}
            </button>
            <button
              type="button"
              title="Delete"
              onClick={() => removeSelected()}
              className="inline-flex size-7 items-center justify-center rounded-lg text-[var(--fg)] transition hover:bg-[var(--accent)]/15 hover:text-[var(--accent)]"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}

        {/* Smart Center Alignment Guides */}
        {board && guides.cx !== undefined && (
          <div
            className="pointer-events-none absolute w-px border-l border-dashed border-[var(--accent)]"
            style={{ left: guides.cx, top: board.y, height: board.h }}
          />
        )}
        {board && guides.cy !== undefined && (
          <div
            className="pointer-events-none absolute h-px border-t border-dashed border-[var(--accent)]"
            style={{ left: board.x, top: guides.cy, width: board.w }}
          />
        )}
      </div>

      {/* Live angle badge while rotating */}
      {rotatingAngle !== null && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-[var(--accent)]/50 bg-[var(--panel)]/95 px-3 py-1 font-mono text-xs font-semibold text-[var(--fg)] shadow-xl">
          {rotatingAngle}°
        </div>
      )}
    </div>
  )
}
