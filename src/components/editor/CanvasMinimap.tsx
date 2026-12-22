"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  MiniMap,
  ReactFlow,
  type Node,
  type NodeProps,
  type Viewport,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { useDesignStore } from "@/store/design-store"
import { shapesOnPage } from "@/lib/pages"
import type { Shape } from "@/lib/types"

type MiniNodeData = {
  shape: Shape
  label: string
}

function InvisibleShapeNode({ data }: NodeProps<Node<MiniNodeData>>) {
  const { shape } = data
  return (
    <div
      style={{
        width: Math.max(4, shape.w),
        height: Math.max(4, shape.h),
        opacity: 0,
        pointerEvents: "none",
      }}
      aria-hidden
    />
  )
}

const nodeTypes = { shapePreview: InvisibleShapeNode }

function shapeToColor(shape: Shape): string {
  if (shape.type === "frame") {
    return shape.fill && shape.fill !== "transparent" ? shape.fill : "#1c1c24"
  }
  if (shape.type === "text") return "#31efb8"
  if (shape.fill && shape.fill !== "transparent") return shape.fill
  if (shape.stroke && shape.stroke !== "transparent") return shape.stroke
  return "#ff3270"
}

function shapesToNodes(shapes: Shape[]): Node<MiniNodeData>[] {
  return shapes
    .filter((s) => s.visible !== false && !s.isMask)
    .map((shape) => ({
      id: shape.id,
      type: "shapePreview" as const,
      position: { x: shape.x, y: shape.y },
      data: {
        shape,
        label: shape.name || shape.type,
      },
      style: {
        width: Math.max(4, shape.w),
        height: Math.max(4, shape.h),
        opacity: 0,
        pointerEvents: "none" as const,
      },
      draggable: false,
      selectable: false,
      connectable: false,
    }))
}

export function CanvasMinimap() {
  const file = useDesignStore((s) => s.activeFile())
  const zoom = useDesignStore((s) => s.zoom)
  const panX = useDesignStore((s) => s.panX)
  const panY = useDesignStore((s) => s.panY)
  const setPan = useDesignStore((s) => s.setPan)
  const setZoom = useDesignStore((s) => s.setZoom)
  const focusShape = useDesignStore((s) => s.focusShape)
  const selectedId = useDesignStore((s) => s.selectedId)
  const previewMode = useDesignStore((s) => s.previewMode)
  const focusMode = useDesignStore((s) => s.focusMode)
  const [open, setOpen] = useState(true)

  useEffect(() => {
    try {
      setOpen(window.localStorage.getItem("lunacy_minimap_open") !== "0")
    } catch {
      /* ignore */
    }
  }, [])

  function setMinimapOpen(next: boolean) {
    setOpen(next)
    try {
      window.localStorage.setItem("lunacy_minimap_open", next ? "1" : "0")
    } catch {
      /* ignore */
    }
  }

  const pageShapes = useMemo(
    () => (file ? shapesOnPage(file) : []),
    [file],
  )

  const nodes = useMemo(() => shapesToNodes(pageShapes), [pageShapes])

  const viewport = useMemo<Viewport>(
    () => ({ x: panX, y: panY, zoom }),
    [panX, panY, zoom],
  )

  const onViewportChange = useCallback(
    (next: Viewport) => {
      const zx = Math.round(next.x)
      const zy = Math.round(next.y)
      if (zx !== Math.round(panX) || zy !== Math.round(panY)) {
        setPan(zx, zy)
        useDesignStore.getState().setFollowingPeerId(null)
      }
      const z = Math.round(next.zoom * 1000) / 1000
      if (Math.abs(z - zoom) > 0.001) {
        setZoom(z)
      }
    },
    [panX, panY, zoom, setPan, setZoom],
  )

  const nodeColor = useCallback((node: Node<MiniNodeData>) => {
    return shapeToColor(node.data.shape)
  }, [])

  const nodeStrokeColor = useCallback(
    (node: Node<MiniNodeData>) => {
      if (node.id === selectedId) return "#ff3270"
      if (node.data.shape.type === "frame") return "#4a4a58"
      return "transparent"
    },
    [selectedId],
  )

  if (!file || previewMode || focusMode || nodes.length === 0) return null

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setMinimapOpen(true)}
        className="absolute right-3 bottom-3 z-30 rounded-md border border-[var(--line)] bg-[var(--ink)]/85 px-2 py-1 font-mono text-[9px] tracking-wide text-[var(--muted)] uppercase backdrop-blur-sm hover:text-[var(--fg)]"
      >
        Overview
      </button>
    )
  }

  return (
    <div
      className="canvas-minimap pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-hidden={false}
    >
      <ReactFlow
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        viewport={viewport}
        onViewportChange={onViewportChange}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        panOnScroll={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
        minZoom={0.1}
        maxZoom={2.5}
        className="!bg-transparent"
        style={{ width: "100%", height: "100%" }}
      >
        <MiniMap
          width={168}
          height={112}
          position="bottom-right"
          pannable
          zoomable
          ariaLabel="Canvas overview"
          nodeColor={nodeColor}
          nodeStrokeColor={nodeStrokeColor}
          nodeStrokeWidth={1.5}
          nodeBorderRadius={3}
          bgColor="#0c0c10"
          maskColor="rgba(255, 50, 112, 0.18)"
          maskStrokeColor="#ff3270"
          maskStrokeWidth={1.5}
          onNodeClick={(_, node) => {
            focusShape(node.id)
          }}
        />
      </ReactFlow>
      <div className="pointer-events-none absolute right-3 bottom-[8.1rem] z-30 flex items-center gap-1">
        <span className="rounded bg-[var(--ink)]/70 px-1.5 py-0.5 font-mono text-[9px] tracking-wide text-[var(--muted)] uppercase backdrop-blur-sm">
          Overview · {nodes.length}
        </span>
        <button
          type="button"
          onClick={() => setMinimapOpen(false)}
          className="pointer-events-auto rounded bg-[var(--ink)]/80 px-1.5 py-0.5 font-mono text-[9px] text-[var(--muted)] uppercase hover:text-[var(--fg)]"
        >
          Hide
        </button>
      </div>
    </div>
  )
}
