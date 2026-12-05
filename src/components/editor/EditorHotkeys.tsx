"use client"

import { useHotkeys } from "@tanstack/react-hotkeys"
import { useDesignStore } from "@/store/design-store"

export function EditorHotkeys({
  onFitBoard,
  onToggleShortcuts,
  onExportJson,
}: {
  onFitBoard: () => void
  onToggleShortcuts: () => void
  onExportJson: () => void
}) {
  const setTool = useDesignStore((s) => s.setTool)
  const select = useDesignStore((s) => s.select)
  const addShape = useDesignStore((s) => s.addShape)
  const updateShape = useDesignStore((s) => s.updateShape)
  const removeShape = useDesignStore((s) => s.removeShape)
  const duplicateShape = useDesignStore((s) => s.duplicateShape)
  const undo = useDesignStore((s) => s.undo)
  const redo = useDesignStore((s) => s.redo)
  const setZoom = useDesignStore((s) => s.setZoom)
  const toggleGrid = useDesignStore((s) => s.toggleGrid)
  const toggleSnap = useDesignStore((s) => s.toggleSnap)
  const flipShape = useDesignStore((s) => s.flipShape)
  const copyStyle = useDesignStore((s) => s.copyStyle)
  const pasteStyle = useDesignStore((s) => s.pasteStyle)
  const copyShapes = useDesignStore((s) => s.copyShapes)
  const pasteShapes = useDesignStore((s) => s.pasteShapes)
  const selectAll = useDesignStore((s) => s.selectAll)
  const groupSelected = useDesignStore((s) => s.groupSelected)
  const ungroupSelected = useDesignStore((s) => s.ungroupSelected)
  const invertShapeColors = useDesignStore((s) => s.invertShapeColors)
  const desaturateShape = useDesignStore((s) => s.desaturateShape)
  const bringForward = useDesignStore((s) => s.bringForward)
  const sendBackward = useDesignStore((s) => s.sendBackward)
  const bringToFront = useDesignStore((s) => s.bringToFront)
  const sendToBack = useDesignStore((s) => s.sendToBack)
  const setSidebarTab = useDesignStore((s) => s.setSidebarTab)
  const selectedId = useDesignStore((s) => s.selectedId)
  const editingTextId = useDesignStore((s) => s.editingTextId)
  const zoom = useDesignStore((s) => s.zoom)

  const canEdit = !editingTextId

  useHotkeys([
    { hotkey: "Mod+Z", callback: () => undo() },
    { hotkey: "Mod+Shift+Z", callback: () => redo() },
    { hotkey: "Mod+Y", callback: () => redo() },
    {
      hotkey: "Mod+D",
      callback: () => {
        if (selectedId) duplicateShape(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+C",
      callback: () => copyShapes(),
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+V",
      callback: () => pasteShapes(),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Mod+Shift+C",
      callback: () => {
        if (selectedId) copyStyle(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+Shift+V",
      callback: () => {
        if (selectedId) pasteStyle(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+A",
      callback: () => selectAll(),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Mod+G",
      callback: () => groupSelected(),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Mod+Shift+G",
      callback: () => ungroupSelected(),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Escape",
      callback: () => select(null),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Backspace",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (shape && shape.type !== "frame") removeShape(shape.id)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Delete",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (shape && shape.type !== "frame") removeShape(shape.id)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },

    { hotkey: "V", callback: () => setTool("select"), options: { enabled: canEdit } },
    { hotkey: "H", callback: () => setTool("hand"), options: { enabled: canEdit } },
    { hotkey: "I", callback: () => setTool("eyedropper"), options: { enabled: canEdit } },
    {
      hotkey: "R",
      callback: () => addShape({ type: "rect" }),
      options: { enabled: canEdit },
    },
    {
      hotkey: "O",
      callback: () => addShape({ type: "ellipse" }),
      options: { enabled: canEdit },
    },
    {
      hotkey: "T",
      callback: () => addShape({ type: "text" }),
      options: { enabled: canEdit },
    },
    {
      hotkey: "S",
      callback: () => addShape({ type: "star" }),
      options: { enabled: canEdit },
    },
    {
      hotkey: "A",
      callback: () => addShape({ type: "arrow" }),
      options: { enabled: canEdit },
    },
    {
      hotkey: "L",
      callback: () => setSidebarTab("layers"),
      options: { enabled: canEdit },
    },
    {
      hotkey: "B",
      callback: () => setSidebarTab("brand"),
      options: { enabled: canEdit },
    },

    {
      hotkey: "F",
      callback: () => {
        if (selectedId) flipShape(selectedId, "x")
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Shift+F",
      callback: () => {
        if (selectedId) flipShape(selectedId, "y")
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+I",
      callback: () => {
        if (selectedId) invertShapeColors(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+Shift+U",
      callback: () => {
        if (selectedId) desaturateShape(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+]",
      callback: () => {
        if (selectedId) bringForward(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+[",
      callback: () => {
        if (selectedId) sendBackward(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+Shift+ArrowUp",
      callback: () => {
        if (selectedId) bringToFront(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+Shift+ArrowDown",
      callback: () => {
        if (selectedId) sendToBack(selectedId)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Mod+;",
      callback: () => toggleGrid(),
      options: { enabled: canEdit },
    },
    {
      hotkey: "Mod+'",
      callback: () => toggleSnap(),
      options: { enabled: canEdit },
    },

    {
      hotkey: "Mod+=",
      callback: () => setZoom(zoom + 0.15),
    },
    {
      hotkey: "Mod+-",
      callback: () => setZoom(zoom - 0.15),
    },
    {
      hotkey: "Mod+0",
      callback: () => setZoom(1),
    },
    {
      hotkey: "Mod+1",
      callback: () => onFitBoard(),
    },
    {
      hotkey: "Mod+/",
      callback: () => onToggleShortcuts(),
    },
    {
      hotkey: "Mod+E",
      callback: () => onExportJson(),
    },
    {
      hotkey: "Mod+Shift+E",
      callback: () => setSidebarTab("effects"),
      options: { enabled: canEdit },
    },

    {
      hotkey: "ArrowLeft",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { x: shape.x - 1 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "ArrowRight",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { x: shape.x + 1 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "ArrowUp",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { y: shape.y - 1 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "ArrowDown",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { y: shape.y + 1 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Shift+ArrowLeft",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { x: shape.x - 10 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Shift+ArrowRight",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { x: shape.x + 10 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Shift+ArrowUp",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { y: shape.y - 10 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
    {
      hotkey: "Shift+ArrowDown",
      callback: () => {
        const shape = useDesignStore.getState().selectedShape()
        if (!shape || shape.locked || shape.type === "frame") return
        updateShape(shape.id, { y: shape.y + 10 }, true)
      },
      options: { enabled: canEdit && Boolean(selectedId) },
    },
  ])

  return null
}
