"use client"

import { create } from "zustand"
import { nanoid } from "nanoid"
import type {
  AutoLayout,
  Constraints,
  DesignFile,
  DesignToken,
  PrototypeLink,
  Shape,
  ShapeType,
  SidebarTab,
  StyleClipboard,
  TokenKind,
  Tool,
} from "@/lib/types"
import {
  applyAutoLayoutToChildren,
  applyConstraintsOnResize,
  defaultLayout,
} from "@/lib/auto-layout"
import { removeToken, tokensFromPalette, upsertToken } from "@/lib/tokens"
import { booleanCompoundPath, pointsToPath } from "@/lib/path-geometry"
import {
  aiAutoLayoutSelection,
  aiFillCopy,
  aiRenameLayers,
  aiSuggestFromPrompt,
} from "@/lib/ai-assist"

type HistorySnapshot = Shape[]

type DesignStore = {
  files: DesignFile[]
  activeFileId: string | null
  tool: Tool
  selectedId: string | null
  editingTextId: string | null
  sidebarTab: SidebarTab | null
  zoom: number
  panX: number
  panY: number
  snapToGuides: boolean
  showGrid: boolean
  showRulers: boolean
  focusMode: boolean
  previewMode: boolean
  selectedIds: string[]
  shapeClipboard: Shape[] | null
  styleClipboard: StyleClipboard | null
  past: HistorySnapshot[]
  future: HistorySnapshot[]

  hydrateFile: (file: DesignFile) => void
  renameFile: (id: string, name: string) => void
  openFile: (id: string) => void
  clearActiveFile: () => void
  revision: number

  setTool: (tool: Tool) => void
  setSidebarTab: (tab: SidebarTab | null) => void
  select: (id: string | null) => void
  toggleSelect: (id: string) => void
  selectMany: (ids: string[]) => void
  addToSelection: (ids: string[]) => void
  selectAll: () => void
  setEditingTextId: (id: string | null) => void
  setZoom: (zoom: number) => void
  zoomBy: (delta: number) => void
  setPan: (x: number, y: number) => void
  toggleSnap: () => void
  toggleGrid: () => void
  toggleRulers: () => void
  toggleFocusMode: () => void
  togglePreviewMode: () => void
  setFocusMode: (on: boolean) => void
  setPreviewMode: (on: boolean) => void

  snapshotHistory: () => void
  undo: () => void
  redo: () => void

  addShape: (partial: Partial<Shape> & { type: ShapeType }) => string
  updateShape: (id: string, patch: Partial<Shape>, recordHistory?: boolean) => void
  removeShape: (id: string) => void
  removeSelected: () => void
  nudgeSelected: (dx: number, dy: number) => void
  moveSelected: (dx: number, dy: number, recordHistory?: boolean) => void
  duplicateShape: (id: string) => string | null
  /** Duplicate current selection, or the active board when nothing is selected. */
  duplicateSelection: () => string | null
  focusShape: (id: string) => void
  flipShape: (id: string, axis: "x" | "y") => void
  rotateShapeBy: (id: string, degrees: number) => void
  toggleLock: (id: string) => void
  copyShapes: () => void
  pasteShapes: () => void
  groupSelected: () => void
  ungroupSelected: () => void
  copyStyle: (id: string) => void
  pasteStyle: (id: string) => void
  invertShapeColors: (id: string) => void
  desaturateShape: (id: string) => void
  bringForward: (id: string) => void
  sendBackward: (id: string) => void
  bringToFront: (id: string) => void
  sendToBack: (id: string) => void
  alignShape: (
    id: string,
    alignment: "left" | "centerX" | "right" | "top" | "centerY" | "bottom"
  ) => void
  alignSelected: (
    alignment: "left" | "centerX" | "right" | "top" | "centerY" | "bottom"
  ) => void
  distributeSelected: (axis: "horizontal" | "vertical") => void

  applyTemplate: (shapes: Omit<Shape, "id">[]) => void
  setBoardBackground: (fill: string, gradient?: string) => void
  resizeBoard: (w: number, h: number) => void
  setActiveBoard: (id: string) => void
  addBoard: (opts?: {
    name?: string
    w?: number
    h?: number
    x?: number
    y?: number
    fill?: string
    breakpoint?: string
  }) => string | null
  duplicateBoard: (id: string) => string | null
  removeBoard: (id: string) => void
  renameBoard: (id: string, name: string) => void
  listBoards: () => Shape[]
  createComponentFromSelection: () => string | null
  detachInstance: (id: string) => void
  setInstanceOverride: (
    id: string,
    patch: NonNullable<Shape["overrides"]>,
  ) => void
  setVariant: (id: string, variant: string, props?: Record<string, string>) => void
  nestComponentUnder: (childMasterId: string, parentComponentId: string) => void

  upsertDesignToken: (input: {
    id?: string
    name: string
    kind: TokenKind
    value: string
  }) => void
  removeDesignToken: (id: string) => void
  importPaletteAsTokens: (name: string, colors: string[]) => void
  bindShapeToken: (
    shapeId: string,
    field: "fillToken" | "strokeToken" | "fontToken" | "radiusToken",
    tokenId: string | undefined,
  ) => void

  setAutoLayout: (frameId: string, layout: Partial<AutoLayout> | null) => void
  reflowAutoLayout: (frameId?: string) => void
  setConstraints: (id: string, constraints: Constraints | null) => void

  searchShapes: (query: string) => Shape[]
  replaceInFile: (opts: {
    scope: "text" | "fill" | "font" | "name"
    find: string
    replace: string
  }) => number

  addPrototypeLink: (fromShapeId: string, toShapeId: string, label?: string) => string
  removePrototypeLink: (id: string) => void
  setPresentMode: (on: boolean) => void
  presentMode: boolean
  presentFrameId: string | null
  navigatePrototype: (toShapeId: string) => void

  toggleExportSlice: (id: string, name?: string) => void

  booleanOperate: (op: "union" | "subtract" | "intersect") => string | null
  setMaskFromSelection: () => void
  clearMask: (id: string) => void
  addPathPoint: (x: number, y: number, close?: boolean) => void
  updatePathPoint: (
    shapeId: string,
    index: number,
    point: { x: number; y: number; cx?: number; cy?: number },
  ) => void
  setActiveBreakpoint: (bp: string) => void
  addBreakpointFrame: (bp: "desktop" | "tablet" | "mobile") => string
  importShapes: (shapes: Omit<Shape, "id">[]) => void
  aiRenameLayers: () => void
  aiFillCopy: () => void
  aiLayoutBoard: () => void
  aiInsertFromPrompt: (prompt: string) => void

  activeFile: () => DesignFile | null
  selectedShape: () => Shape | null
  activeBoard: () => Shape | null
  mutableSelectedIds: () => string[]
}

const defaultShape = (type: ShapeType): Omit<Shape, "id" | "name"> => ({
  type,
  x: 160,
  y: 160,
  w:
    type === "text"
      ? 280
      : type === "line"
        ? 220
        : type === "image"
          ? 260
          : type === "arrow"
            ? 220
            : type === "path"
              ? 200
              : 180,
  h:
    type === "text"
      ? 56
      : type === "line"
        ? 4
        : type === "image"
          ? 200
          : type === "ellipse" || type === "star" || type === "hexagon" || type === "heart"
            ? 160
            : type === "arrow"
              ? 72
              : type === "diamond"
                ? 160
              : type === "path"
                ? 160
                : 120,
  fill:
    type === "frame"
      ? "#ffffff"
      : type === "text"
        ? "#f4f4f7"
        : type === "ellipse"
          ? "#31efb8"
          : type === "star"
            ? "#ffb020"
            : type === "triangle"
              ? "#38bdf8"
              : type === "hexagon"
                ? "#a855f7"
                : type === "diamond"
                  ? "#22c55e"
                  : type === "arrow"
                    ? "#ff3270"
                    : type === "heart"
                      ? "#ff3270"
                      : "#ff3270",
  stroke: type === "frame" ? "#343442" : type === "line" ? "#f4f4f7" : "transparent",
  strokeWidth: type === "frame" ? 1 : type === "line" ? 4 : 0,
  radius: type === "ellipse" ? 999 : type === "frame" || type === "line" ? 0 : 12,
  opacity: 1,
  rotation: 0,
  shadow: false,
  glow: false,
  blur: 0,
  flipX: false,
  flipY: false,
  blendMode: "normal",
  brightness: 100,
  contrast: 100,
  saturate: 100,
  text: type === "text" ? "Klikni dvakrát pre úpravu" : undefined,
  fontSize: 32,
  fontFamily: "var(--font-outfit), sans-serif",
  fontWeight: 600,
  fontStyle: "normal",
  textAlign: "left",
  letterSpacing: 0,
  lineHeight: 1.2,
  visible: true,
  locked: false,
  pathPoints: type === "path" ? [] : undefined,
  pathClosed: type === "path" ? false : undefined,
  booleanFillRule: type === "path" ? "nonzero" : undefined,
})

const MAX_HISTORY = 40

function pushPast(past: HistorySnapshot[], current: Shape[]): HistorySnapshot[] {
  const next = [...past, structuredClone(current)]
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next
}

export const useDesignStore = create<DesignStore>()((set, get) => ({
      files: [],
      activeFileId: null,
      tool: "select",
      selectedId: null,
      editingTextId: null,
      sidebarTab: "templates",
      zoom: 1,
      panX: 80,
      panY: 48,
      snapToGuides: true,
      showGrid: false,
      showRulers: false,
      focusMode: false,
      previewMode: false,
      selectedIds: [],
      shapeClipboard: null,
      styleClipboard: null,
      past: [],
      future: [],
      revision: 0,
      presentMode: false,
      presentFrameId: null,

      hydrateFile: (file) => {
        const frames = (file.shapes ?? []).filter((s) => s.type === "frame")
        const activeBoardId =
          file.activeBoardId && frames.some((f) => f.id === file.activeBoardId)
            ? file.activeBoardId
            : frames[0]?.id
        set({
          files: [
            structuredClone({
              ...file,
              tokens: file.tokens ?? [],
              prototypeLinks: file.prototypeLinks ?? [],
              activeBoardId,
            }),
          ],
          activeFileId: file.id,
          selectedId: null,
          selectedIds: [],
          editingTextId: null,
          tool: "select",
          past: [],
          future: [],
          revision: 0,
          focusMode: false,
          previewMode: false,
          presentMode: false,
          presentFrameId: null,
        })
      },

      renameFile: (id, name) =>
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === id ? { ...f, name, updatedAt: Date.now() } : f
          ),
        })),

      clearActiveFile: () =>
        set({
          files: [],
          activeFileId: null,
          selectedId: null,
          selectedIds: [],
          editingTextId: null,
          past: [],
          future: [],
          revision: 0,
          focusMode: false,
          previewMode: false,
          presentMode: false,
          presentFrameId: null,
        }),

      openFile: (id) =>
        set({
          activeFileId: id,
          selectedId: null,
          selectedIds: [],
          editingTextId: null,
          tool: "select",
          zoom: 1,
          panX: 60,
          panY: 40,
          past: [],
          future: [],
        }),

      setTool: (tool) =>
        set({
          tool,
          selectedId: tool === "select" ? get().selectedId : null,
          selectedIds: tool === "select" ? get().selectedIds : [],
          editingTextId: null,
        }),

      setSidebarTab: (sidebarTab) => set({ sidebarTab }),

      select: (id) =>
        set((s) => ({
          selectedId: id,
          selectedIds: id ? [id] : [],
          editingTextId: s.editingTextId === id ? s.editingTextId : null,
          tool: "select",
        })),

      toggleSelect: (id) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!shape || shape.type === "frame") return
        set((s) => {
          const has = s.selectedIds.includes(id)
          const selectedIds = has
            ? s.selectedIds.filter((sid) => sid !== id)
            : [...s.selectedIds, id]
          return {
            selectedIds,
            selectedId: selectedIds[selectedIds.length - 1] ?? null,
            editingTextId: null,
            tool: "select" as const,
          }
        })
      },

      selectMany: (ids) => {
        const file = get().activeFile()
        if (!file) return
        const selectedIds = ids.filter((id) => {
          const shape = file.shapes.find((s) => s.id === id)
          return shape && shape.type !== "frame" && shape.visible !== false
        })
        set({
          selectedIds,
          selectedId: selectedIds[selectedIds.length - 1] ?? null,
          editingTextId: null,
          tool: "select",
        })
      },

      addToSelection: (ids) => {
        const file = get().activeFile()
        if (!file) return
        const extra = ids.filter((id) => {
          const shape = file.shapes.find((s) => s.id === id)
          return shape && shape.type !== "frame" && shape.visible !== false
        })
        set((s) => {
          const selectedIds = Array.from(new Set([...s.selectedIds, ...extra]))
          return {
            selectedIds,
            selectedId: selectedIds[selectedIds.length - 1] ?? null,
            editingTextId: null,
            tool: "select" as const,
          }
        })
      },

      selectAll: () => {
        const file = get().activeFile()
        if (!file) return
        const ids = file.shapes
          .filter((s) => s.type !== "frame" && s.visible !== false)
          .map((s) => s.id)
        set({
          selectedIds: ids,
          selectedId: ids[ids.length - 1] ?? null,
          tool: "select",
          editingTextId: null,
        })
      },

      setEditingTextId: (editingTextId) => set({ editingTextId }),
      setZoom: (zoom) => set({ zoom: Math.min(2.5, Math.max(0.25, zoom)) }),
      zoomBy: (delta) => {
        const current = get().zoom
        get().setZoom(Number((current + delta).toFixed(2)))
      },
      setPan: (panX, panY) => set({ panX, panY }),
      toggleSnap: () => set((s) => ({ snapToGuides: !s.snapToGuides })),
      toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
      toggleRulers: () => set((s) => ({ showRulers: !s.showRulers })),
      toggleFocusMode: () =>
        set((s) => ({
          focusMode: !s.focusMode,
          previewMode: s.focusMode ? s.previewMode : false,
        })),
      togglePreviewMode: () =>
        set((s) => ({
          previewMode: !s.previewMode,
          focusMode: !s.previewMode ? true : s.focusMode,
        })),
      setFocusMode: (focusMode) => set({ focusMode }),
      setPreviewMode: (previewMode) => set({ previewMode, focusMode: previewMode }),

      snapshotHistory: () => {
        const file = get().activeFile()
        if (!file) return
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
        }))
      },

      undo: () => {
        const { past, future } = get()
        const file = get().activeFile()
        if (!file || past.length === 0) return
        const previous = past[past.length - 1]!
        set((s) => ({
          past: s.past.slice(0, -1),
          future: [structuredClone(file.shapes), ...future].slice(0, MAX_HISTORY),
          selectedId: null,
          editingTextId: null,
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes: previous, updatedAt: Date.now() }
              : f
          ),
        }))
      },

      redo: () => {
        const { past, future } = get()
        const file = get().activeFile()
        if (!file || future.length === 0) return
        const next = future[0]!
        set((s) => ({
          past: pushPast(past, file.shapes),
          future: s.future.slice(1),
          selectedId: null,
          editingTextId: null,
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes: next, updatedAt: Date.now() }
              : f
          ),
        }))
      },

      addShape: (partial) => {
        if (partial.type === "frame" && partial.x == null && partial.y == null) {
          return (
            get().addBoard({
              name: partial.name,
              w: partial.w,
              h: partial.h,
              fill: partial.fill,
            }) ?? ""
          )
        }

        const id = nanoid(8)
        const file = get().activeFile()
        const board = get().activeBoard()
        const base = defaultShape(partial.type)

        const w = partial.w ?? base.w
        const h = partial.h ?? base.h
        const offset = ((file?.shapes.length ?? 0) % 6) * 14
        const defaultX = board
          ? Math.round(board.x + (board.w - w) / 2 + offset - 28)
          : base.x + offset
        const defaultY = board
          ? Math.round(board.y + (board.h - h) / 2 + offset - 28)
          : base.y + offset

        const labelMap: Record<ShapeType, string> = {
          frame: "Board",
          rect: "Obdĺžnik",
          ellipse: "Kruh",
          triangle: "Trojuholník",
          star: "Hviezda",
          hexagon: "Šesťuholník",
          diamond: "Kosoštvorec",
          arrow: "Šípka",
          heart: "Srdce",
          line: "Čiara",
          text: "Text",
          image: "Obrázok",
          path: "Cesta",
        }

        const shape: Shape = {
          id,
          name: partial.name ?? `${labelMap[partial.type]} ${(file?.shapes.length ?? 0) + 1}`,
          ...base,
          x: partial.x ?? defaultX,
          y: partial.y ?? defaultY,
          ...partial,
        }

        const fileId = get().activeFileId
        if (!fileId || !file) return id
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [...f.shapes, shape],
                }
              : f
          ),
          selectedId: id,
          tool: "select",
        }))
        return id
      },

      updateShape: (id, patch, recordHistory = false) => {
        const file = get().activeFile()
        if (!file) return
        const target = file.shapes.find((s) => s.id === id)
        set((s) => ({
          ...(recordHistory
            ? { past: pushPast(s.past, file.shapes), future: [] }
            : {}),
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) => {
                    if (sh.id === id) {
                      const next: Shape = { ...sh, ...patch }
                      if ("gradient" in patch && patch.gradient == null) {
                        delete next.gradient
                      }
                      if ("instanceOf" in patch && patch.instanceOf == null) {
                        delete next.instanceOf
                      }
                      if ("overrides" in patch && patch.overrides == null) {
                        delete next.overrides
                      }
                      return next
                    }
                    // Propagate master edits to instances (non-overridden fields).
                    if (
                      target?.componentId &&
                      sh.instanceOf === target.componentId
                    ) {
                      const next = { ...sh }
                      const keys = Object.keys(patch) as (keyof Shape)[]
                      for (const key of keys) {
                        if (key === "x" || key === "y" || key === "id" || key === "name") {
                          continue
                        }
                        if (sh.overrides && key in sh.overrides) continue
                        // @ts-expect-error dynamic assign from patch
                        next[key] = patch[key]
                      }
                      return next
                    }
                    return sh
                  }),
                }
              : f
          ),
        }))
      },

      removeShape: (id) => {
        const file = get().activeFile()
        if (!file) return
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.filter((sh) => sh.id !== id),
                }
              : f
          ),
          selectedId: s.selectedId === id ? null : s.selectedId,
          selectedIds: s.selectedIds.filter((sid) => sid !== id),
          editingTextId: s.editingTextId === id ? null : s.editingTextId,
        }))
      },

      removeSelected: () => {
        const file = get().activeFile()
        if (!file) return
        const ids = new Set(get().mutableSelectedIds())
        if (ids.size === 0) return
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.filter((sh) => !ids.has(sh.id)),
                }
              : f
          ),
          selectedId: null,
          selectedIds: [],
          editingTextId: null,
        }))
      },

      nudgeSelected: (dx, dy) => {
        get().moveSelected(dx, dy, true)
      },

      moveSelected: (dx, dy, recordHistory = false) => {
        const file = get().activeFile()
        if (!file) return
        const ids = new Set(
          get()
            .mutableSelectedIds()
            .filter((id) => {
              const shape = file.shapes.find((s) => s.id === id)
              return shape && !shape.locked
            }),
        )
        if (ids.size === 0) return
        set((s) => ({
          ...(recordHistory
            ? { past: pushPast(s.past, file.shapes), future: [] }
            : {}),
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) =>
                    ids.has(sh.id)
                      ? {
                          ...sh,
                          x: Math.round(sh.x + dx),
                          y: Math.round(sh.y + dy),
                        }
                      : sh,
                  ),
                }
              : f
          ),
        }))
      },

      duplicateShape: (id) => {
        const file = get().activeFile()
        if (!file) return null
        const target = file.shapes.find((s) => s.id === id)
        if (!target) return null
        if (target.type === "frame") {
          return get().duplicateBoard(id)
        }
        const copyId = nanoid(8)
        const copy: Shape = {
          ...structuredClone(target),
          id: copyId,
          name: `${target.name} kópia`,
          x: target.x + 24,
          y: target.y + 24,
          locked: false,
          componentId: undefined,
          instanceOf: target.instanceOf,
        }
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [...f.shapes, copy],
                }
              : f
          ),
          selectedId: copyId,
          selectedIds: [copyId],
        }))
        return copyId
      },

      duplicateSelection: () => {
        const file = get().activeFile()
        if (!file) return null
        const ids = get().mutableSelectedIds()
        if (ids.length === 0) {
          const board = get().activeBoard()
          if (!board) return null
          return get().duplicateBoard(board.id)
        }
        if (ids.length === 1) {
          return get().duplicateShape(ids[0]!)
        }
        const targets = file.shapes.filter(
          (s) => ids.includes(s.id) && s.type !== "frame",
        )
        if (targets.length === 0) return null
        const copies = targets.map((target) => {
          const copyId = nanoid(8)
          return {
            ...structuredClone(target),
            id: copyId,
            name: `${target.name} kópia`,
            x: target.x + 24,
            y: target.y + 24,
            locked: false,
            componentId: undefined,
          } satisfies Shape
        })
        const newIds = copies.map((c) => c.id)
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [...f.shapes, ...copies],
                }
              : f,
          ),
          selectedId: newIds[newIds.length - 1] ?? null,
          selectedIds: newIds,
        }))
        return newIds[0] ?? null
      },

      focusShape: (id) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!shape) return
        if (shape.type === "frame") {
          get().setActiveBoard(id)
        } else {
          const board = file!.shapes.find(
            (b) =>
              b.type === "frame" &&
              shape.x >= b.x &&
              shape.y >= b.y &&
              shape.x + shape.w <= b.x + b.w + 1 &&
              shape.y + shape.h <= b.y + b.h + 1,
          )
          if (board) get().setActiveBoard(board.id)
          get().select(id)
        }
        const zoom = get().zoom
        get().setPan(
          Math.round(120 - shape.x * zoom),
          Math.round(80 - shape.y * zoom),
        )
      },

      flipShape: (id, axis) => {
        const shape = get().selectedShape()
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === id) ?? shape
        if (!target || target.type === "frame") return
        if (axis === "x") {
          get().updateShape(id, { flipX: !target.flipX }, true)
        } else {
          get().updateShape(id, { flipY: !target.flipY }, true)
        }
      },

      rotateShapeBy: (id, degrees) => {
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === id)
        if (!target || target.type === "frame") return
        const next = ((target.rotation ?? 0) + degrees) % 360
        get().updateShape(id, { rotation: next < 0 ? next + 360 : next }, true)
      },

      toggleLock: (id) => {
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === id)
        if (!target || target.type === "frame") return
        get().updateShape(id, { locked: !target.locked }, true)
      },

      copyShapes: () => {
        const file = get().activeFile()
        if (!file) return
        const ids = get().mutableSelectedIds()
        const shapes = file.shapes.filter((s) => ids.includes(s.id))
        if (shapes.length === 0) return
        set({ shapeClipboard: structuredClone(shapes) })
      },

      pasteShapes: () => {
        const file = get().activeFile()
        const clip = get().shapeClipboard
        if (!file || !clip?.length) return
        const pasted: Shape[] = clip.map((s) => ({
          ...structuredClone(s),
          id: nanoid(8),
          name: `${s.name} kópia`,
          x: s.x + 28,
          y: s.y + 28,
          locked: false,
          groupId: undefined,
        }))
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [...f.shapes, ...pasted],
                }
              : f
          ),
          selectedIds: pasted.map((p) => p.id),
          selectedId: pasted[pasted.length - 1]?.id ?? null,
          tool: "select",
        }))
      },

      groupSelected: () => {
        const file = get().activeFile()
        const ids = get().mutableSelectedIds()
        if (!file || ids.length < 2) return
        const groupId = nanoid(8)
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) =>
                    ids.includes(sh.id) ? { ...sh, groupId } : sh
                  ),
                }
              : f
          ),
        }))
      },

      ungroupSelected: () => {
        const file = get().activeFile()
        const ids = get().mutableSelectedIds()
        if (!file || ids.length === 0) return
        const groupIds = new Set(
          file.shapes
            .filter((s) => ids.includes(s.id) && s.groupId)
            .map((s) => s.groupId as string),
        )
        if (groupIds.size === 0) return
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) => {
                    if (!sh.groupId || !groupIds.has(sh.groupId)) return sh
                    const next = { ...sh }
                    delete next.groupId
                    return next
                  }),
                }
              : f
          ),
        }))
      },

      copyStyle: (id) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!shape) return
        set({
          styleClipboard: {
            fill: shape.fill,
            gradient: shape.gradient,
            stroke: shape.stroke,
            strokeWidth: shape.strokeWidth,
            radius: shape.radius,
            opacity: shape.opacity,
            shadow: shape.shadow,
            glow: shape.glow,
            blur: shape.blur,
            fontSize: shape.fontSize,
            fontFamily: shape.fontFamily,
            fontWeight: shape.fontWeight,
            fontStyle: shape.fontStyle,
            textAlign: shape.textAlign,
            letterSpacing: shape.letterSpacing,
            lineHeight: shape.lineHeight,
          },
        })
      },

      pasteStyle: (id) => {
        const clip = get().styleClipboard
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!clip || !shape || shape.type === "frame") return
        const patch: Partial<Shape> = {
          fill: clip.fill,
          gradient: clip.gradient,
          stroke: clip.stroke,
          strokeWidth: clip.strokeWidth,
          radius: clip.radius,
          opacity: clip.opacity,
          shadow: clip.shadow,
          glow: clip.glow,
          blur: clip.blur,
        }
        if (shape.type === "text") {
          patch.fontSize = clip.fontSize
          patch.fontFamily = clip.fontFamily
          patch.fontWeight = clip.fontWeight
          patch.fontStyle = clip.fontStyle
          patch.textAlign = clip.textAlign
          patch.letterSpacing = clip.letterSpacing
          patch.lineHeight = clip.lineHeight
        }
        get().updateShape(id, patch, true)
      },

      invertShapeColors: (id) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!shape || shape.type === "frame" || shape.type === "image") return
        const invertHex = (value: string) => {
          if (!value.startsWith("#") || (value.length !== 7 && value.length !== 4)) {
            return value === "transparent" ? "#000000" : value
          }
          const hex =
            value.length === 4
              ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
              : value
          const num = parseInt(hex.slice(1), 16)
          const inverted = (0xffffff ^ num).toString(16).padStart(6, "0")
          return `#${inverted}`
        }
        get().updateShape(
          id,
          {
            fill: invertHex(shape.fill),
            stroke:
              shape.stroke && shape.stroke !== "transparent"
                ? invertHex(shape.stroke)
                : shape.stroke,
            gradient: undefined,
          },
          true,
        )
      },

      desaturateShape: (id) => {
        const shape = get().activeFile()?.shapes.find((s) => s.id === id)
        if (!shape || shape.type === "frame") return
        get().updateShape(id, { saturate: 0 }, true)
      },

      bringForward: (id) => {
        const file = get().activeFile()
        if (!file) return
        const i = file.shapes.findIndex((s) => s.id === id)
        if (i < 0 || i >= file.shapes.length - 1) return
        const shapes = [...file.shapes]
        ;[shapes[i], shapes[i + 1]] = [shapes[i + 1]!, shapes[i]!]
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f
          ),
        }))
      },

      sendBackward: (id) => {
        const file = get().activeFile()
        if (!file) return
        const i = file.shapes.findIndex((s) => s.id === id)
        // Keep shapes above the primary board frame at index 0
        const minIdx = file.shapes[0]?.type === "frame" && i > 0 ? 1 : 0
        if (i <= minIdx) return
        const shapes = [...file.shapes]
        ;[shapes[i - 1], shapes[i]] = [shapes[i]!, shapes[i - 1]!]
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f
          ),
        }))
      },

      bringToFront: (id) => {
        const file = get().activeFile()
        if (!file) return
        const target = file.shapes.find((s) => s.id === id)
        if (!target) return
        const shapes = [...file.shapes.filter((s) => s.id !== id), target]
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f
          ),
        }))
      },

      sendToBack: (id) => {
        const file = get().activeFile()
        if (!file) return
        const target = file.shapes.find((s) => s.id === id)
        if (!target) return
        const rest = file.shapes.filter((s) => s.id !== id)
        const hasBaseFrame = rest[0]?.type === "frame" && target.type !== "frame"
        const shapes = hasBaseFrame
          ? [rest[0]!, target, ...rest.slice(1)]
          : [target, ...rest]
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f
          ),
        }))
      },

      alignShape: (id, alignment) => {
        const file = get().activeFile()
        const board = get().activeBoard()
        if (!file || !board) return
        const shape = file.shapes.find((s) => s.id === id)
        if (!shape || shape.id === board.id) return
        const patch: Partial<Shape> = {}
        if (alignment === "left") patch.x = board.x + 24
        if (alignment === "centerX") patch.x = Math.round(board.x + (board.w - shape.w) / 2)
        if (alignment === "right") patch.x = Math.round(board.x + board.w - shape.w - 24)
        if (alignment === "top") patch.y = board.y + 24
        if (alignment === "centerY") patch.y = Math.round(board.y + (board.h - shape.h) / 2)
        if (alignment === "bottom") patch.y = Math.round(board.y + board.h - shape.h - 24)
        get().updateShape(id, patch, true)
      },

      alignSelected: (alignment) => {
        const ids = get().mutableSelectedIds()
        if (ids.length === 0) return
        get().snapshotHistory()
        for (const id of ids) {
          get().alignShape(id, alignment)
        }
      },

      distributeSelected: (axis) => {
        const file = get().activeFile()
        const ids = get().mutableSelectedIds()
        if (!file || ids.length < 3) return
        const shapes = file.shapes
          .filter((s) => ids.includes(s.id))
          .sort((a, b) => (axis === "horizontal" ? a.x - b.x : a.y - b.y))
        if (shapes.length < 3) return
        const first = shapes[0]!
        const last = shapes[shapes.length - 1]!
        get().snapshotHistory()
        if (axis === "horizontal") {
          const span = last.x + last.w - first.x
          const totalW = shapes.reduce((sum, s) => sum + s.w, 0)
          const gap = (span - totalW) / (shapes.length - 1)
          let cursor = first.x
          shapes.forEach((s, i) => {
            if (i === 0) {
              cursor = s.x + s.w + gap
              return
            }
            get().updateShape(s.id, { x: Math.round(cursor) }, false)
            cursor += s.w + gap
          })
        } else {
          const span = last.y + last.h - first.y
          const totalH = shapes.reduce((sum, s) => sum + s.h, 0)
          const gap = (span - totalH) / (shapes.length - 1)
          let cursor = first.y
          shapes.forEach((s, i) => {
            if (i === 0) {
              cursor = s.y + s.h + gap
              return
            }
            get().updateShape(s.id, { y: Math.round(cursor) }, false)
            cursor += s.h + gap
          })
        }
        set((s) => ({ revision: s.revision + 1 }))
      },

      applyTemplate: (templateShapes) => {
        const file = get().activeFile()
        if (!file) return
        const hydrated: Shape[] = templateShapes.map((sh) => ({
          ...structuredClone(sh),
          id: nanoid(8),
        }))
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          selectedId: null,
          editingTextId: null,
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes: hydrated, updatedAt: Date.now() }
              : f
          ),
        }))
      },

      setBoardBackground: (fill, gradient) => {
        const board = get().activeBoard()
        if (!board) return
        get().updateShape(
          board.id,
          {
            fill,
            gradient: gradient && gradient.trim() ? gradient : undefined,
          },
          true,
        )
      },

      setActiveBoard: (id) => {
        const file = get().activeFile()
        if (!file) return
        const frame = file.shapes.find((s) => s.id === id && s.type === "frame")
        if (!frame) return
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, activeBoardId: id, updatedAt: Date.now() }
              : f,
          ),
        }))
      },

      listBoards: () => {
        const file = get().activeFile()
        if (!file) return []
        return file.shapes.filter((s) => s.type === "frame")
      },

      addBoard: (opts) => {
        const file = get().activeFile()
        if (!file) return null
        const frames = file.shapes.filter((s) => s.type === "frame")
        const rightmost = frames.reduce(
          (max, f) => Math.max(max, f.x + f.w),
          40,
        )
        const w = opts?.w ?? 720
        const h = opts?.h ?? 480
        const id = nanoid(8)
        const name = opts?.name?.trim() || `Board ${frames.length + 1}`
        const shape: Shape = {
          ...defaultShape("frame"),
          id,
          name,
          x: opts?.x ?? Math.round(rightmost + 80),
          y: opts?.y ?? frames[0]?.y ?? 60,
          w,
          h,
          fill: opts?.fill ?? "#ffffff",
          breakpoint: opts?.breakpoint,
        }
        const otherFrames = frames
        const nonFrames = file.shapes.filter((s) => s.type !== "frame")
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  shapes: [...otherFrames, shape, ...nonFrames],
                  updatedAt: Date.now(),
                  activeBoardId: id,
                }
              : f,
          ),
          selectedId: null,
          selectedIds: [],
          tool: "select",
        }))
        return id
      },

      duplicateBoard: (id) => {
        const file = get().activeFile()
        if (!file) return null
        const source = file.shapes.find((s) => s.id === id && s.type === "frame")
        if (!source) return null
        const children = file.shapes.filter(
          (s) =>
            s.type !== "frame" &&
            s.x >= source.x &&
            s.y >= source.y &&
            s.x + s.w <= source.x + source.w + 1 &&
            s.y + s.h <= source.y + source.h + 1,
        )
        const frames = file.shapes.filter((s) => s.type === "frame")
        const rightmost = frames.reduce(
          (max, f) => Math.max(max, f.x + f.w),
          source.x + source.w,
        )
        const dx = Math.round(rightmost + 80 - source.x)
        const newBoardId = nanoid(8)
        const newBoard: Shape = {
          ...structuredClone(source),
          id: newBoardId,
          name: `${source.name} copy`,
          x: source.x + dx,
        }
        const clonedChildren = children.map((s) => ({
          ...structuredClone(s),
          id: nanoid(8),
          x: s.x + dx,
          componentId: undefined,
          instanceOf: undefined,
        }))
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  shapes: [...f.shapes, newBoard, ...clonedChildren],
                  activeBoardId: newBoardId,
                  updatedAt: Date.now(),
                }
              : f,
          ),
          selectedId: null,
          selectedIds: [],
        }))
        return newBoardId
      },

      removeBoard: (id) => {
        const file = get().activeFile()
        if (!file) return
        const frames = file.shapes.filter((s) => s.type === "frame")
        if (frames.length <= 1) return
        const remaining = frames.filter((f) => f.id !== id)
        const nextActive =
          file.activeBoardId === id
            ? remaining[0]?.id
            : file.activeBoardId
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  shapes: f.shapes.filter((sh) => sh.id !== id),
                  activeBoardId: nextActive,
                  updatedAt: Date.now(),
                }
              : f,
          ),
          selectedId: null,
          selectedIds: [],
        }))
      },

      renameBoard: (id, name) => {
        const clean = name.trim()
        if (!clean) return
        get().updateShape(id, { name: clean }, true)
      },

      resizeBoard: (w, h) => {
        const file = get().activeFile()
        const board = get().activeBoard()
        if (!file || !board) return
        const prev = { x: board.x, y: board.y, w: board.w, h: board.h }
        const next = { x: board.x, y: board.y, w, h }
        const withConstraints = applyConstraintsOnResize(
          file.shapes,
          board.id,
          prev,
          next,
        )
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: withConstraints.map((sh) =>
                    sh.id === board.id ? { ...sh, w, h } : sh,
                  ),
                }
              : f,
          ),
        }))
      },

      createComponentFromSelection: () => {
        const file = get().activeFile()
        if (!file) return null
        const ids = get().mutableSelectedIds()
        if (ids.length === 0) return null
        const componentId = nanoid(8)
        const masters = file.shapes.filter((s) => ids.includes(s.id))
        const instances: Shape[] = masters.map((shape) => ({
          ...structuredClone(shape),
          id: nanoid(8),
          name: `${shape.name} instance`,
          x: shape.x + 28,
          y: shape.y + 28,
          instanceOf: componentId,
          componentId: undefined,
          overrides: {},
        }))
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [
                    ...f.shapes.map((sh) =>
                      ids.includes(sh.id)
                        ? { ...sh, componentId, name: `${sh.name} · master` }
                        : sh,
                    ),
                    ...instances,
                  ],
                }
              : f
          ),
          selectedIds: instances.map((i) => i.id),
          selectedId: instances[instances.length - 1]?.id ?? null,
        }))
        return componentId
      },

      detachInstance: (id) => {
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === id)
        if (!target?.instanceOf) return
        get().updateShape(
          id,
          {
            instanceOf: undefined,
            overrides: undefined,
            name: target.name.replace(/ instance$/i, ""),
          },
          true,
        )
      },

      setInstanceOverride: (id, patch) => {
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === id)
        if (!target?.instanceOf) return
        get().updateShape(
          id,
          {
            ...patch,
            overrides: { ...(target.overrides ?? {}), ...patch },
          },
          true,
        )
      },

      setVariant: (id, variant, props) => {
        get().updateShape(
          id,
          { variant, variantProps: props ?? { variant } },
          true,
        )
      },

      nestComponentUnder: (childMasterId, parentComponentId) => {
        get().updateShape(
          childMasterId,
          { parentComponentId },
          true,
        )
      },

      upsertDesignToken: (input) => {
        const file = get().activeFile()
        if (!file) return
        const tokens = upsertToken(file.tokens ?? [], input)
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, tokens, updatedAt: Date.now() }
              : f,
          ),
        }))
      },

      removeDesignToken: (id) => {
        const file = get().activeFile()
        if (!file) return
        const tokens = removeToken(file.tokens ?? [], id)
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  tokens,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) => {
                    const next = { ...sh }
                    if (next.fillToken === id) delete next.fillToken
                    if (next.strokeToken === id) delete next.strokeToken
                    if (next.fontToken === id) delete next.fontToken
                    if (next.radiusToken === id) delete next.radiusToken
                    return next
                  }),
                }
              : f,
          ),
        }))
      },

      importPaletteAsTokens: (name, colors) => {
        const file = get().activeFile()
        if (!file) return
        const added = tokensFromPalette(name, colors)
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  tokens: [...(f.tokens ?? []), ...added],
                  updatedAt: Date.now(),
                }
              : f,
          ),
        }))
      },

      bindShapeToken: (shapeId, field, tokenId) => {
        const file = get().activeFile()
        if (!file) return
        const token = (file.tokens ?? []).find((t) => t.id === tokenId)
        const patch: Partial<Shape> = { [field]: tokenId }
        if (token) {
          if (field === "fillToken") patch.fill = token.value
          if (field === "strokeToken") patch.stroke = token.value
          if (field === "fontToken") patch.fontFamily = token.value
          if (field === "radiusToken") patch.radius = Number(token.value) || 0
        }
        if (!tokenId) {
          delete (patch as Record<string, unknown>)[field]
          get().updateShape(shapeId, { [field]: undefined } as Partial<Shape>, true)
          return
        }
        get().updateShape(shapeId, patch, true)
      },

      setAutoLayout: (frameId, layout) => {
        const file = get().activeFile()
        if (!file) return
        const frame = file.shapes.find((s) => s.id === frameId)
        if (!frame) return
        const nextLayout =
          layout === null
            ? undefined
            : { ...defaultLayout(), ...(frame.layout ?? {}), ...layout }
        let shapes = file.shapes.map((s) =>
          s.id === frameId
            ? { ...s, layout: nextLayout }
            : s,
        )
        if (nextLayout && nextLayout.mode !== "none") {
          const parent = shapes.find((s) => s.id === frameId)!
          shapes = applyAutoLayoutToChildren(parent, shapes)
        }
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes, updatedAt: Date.now() }
              : f,
          ),
        }))
      },

      reflowAutoLayout: (frameId) => {
        const file = get().activeFile()
        if (!file) return
        const frames = file.shapes.filter(
          (s) =>
            s.layout &&
            s.layout.mode !== "none" &&
            (!frameId || s.id === frameId),
        )
        let shapes = file.shapes
        for (const frame of frames) {
          shapes = applyAutoLayoutToChildren(frame, shapes)
        }
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes, updatedAt: Date.now() }
              : f,
          ),
        }))
      },

      setConstraints: (id, constraints) => {
        get().updateShape(
          id,
          { constraints: constraints ?? undefined },
          true,
        )
      },

      searchShapes: (query) => {
        const file = get().activeFile()
        if (!file || !query.trim()) return []
        const q = query.trim().toLowerCase()
        return file.shapes.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.text ?? "").toLowerCase().includes(q) ||
            s.fill.toLowerCase().includes(q) ||
            (s.fontFamily ?? "").toLowerCase().includes(q),
        )
      },

      replaceInFile: ({ scope, find, replace }) => {
        const file = get().activeFile()
        if (!file || !find) return 0
        let count = 0
        const shapes = file.shapes.map((s) => {
          if (scope === "text" && s.text?.includes(find)) {
            count++
            return { ...s, text: s.text.split(find).join(replace) }
          }
          if (scope === "fill" && s.fill === find) {
            count++
            return { ...s, fill: replace }
          }
          if (scope === "font" && (s.fontFamily ?? "").includes(find)) {
            count++
            return {
              ...s,
              fontFamily: (s.fontFamily ?? "").split(find).join(replace),
            }
          }
          if (scope === "name" && s.name.includes(find)) {
            count++
            return { ...s, name: s.name.split(find).join(replace) }
          }
          return s
        })
        if (count === 0) return 0
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, shapes, updatedAt: Date.now() }
              : f,
          ),
        }))
        return count
      },

      addPrototypeLink: (fromShapeId, toShapeId, label) => {
        const file = get().activeFile()
        if (!file) return ""
        const link: PrototypeLink = {
          id: nanoid(8),
          fromShapeId,
          toShapeId,
          trigger: "click",
          label,
        }
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  prototypeLinks: [...(f.prototypeLinks ?? []), link],
                  updatedAt: Date.now(),
                }
              : f,
          ),
        }))
        return link.id
      },

      removePrototypeLink: (id) => {
        const file = get().activeFile()
        if (!file) return
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  prototypeLinks: (f.prototypeLinks ?? []).filter(
                    (l) => l.id !== id,
                  ),
                  updatedAt: Date.now(),
                }
              : f,
          ),
        }))
      },

      setPresentMode: (on) => {
        const board = get().activeBoard()
        set({
          presentMode: on,
          previewMode: on,
          presentFrameId: on ? board?.id ?? null : null,
        })
      },

      navigatePrototype: (toShapeId) => {
        const file = get().activeFile()
        const target = file?.shapes.find((s) => s.id === toShapeId)
        if (!target) return
        set({ presentFrameId: toShapeId, selectedId: toShapeId })
        // Pan to target
        const zoom = get().zoom
        get().setPan(80 - target.x * zoom, 48 - target.y * zoom)
      },

      toggleExportSlice: (id, name) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === id)
        if (!shape) return
        get().updateShape(
          id,
          {
            exportSlice: !shape.exportSlice,
            exportName: name ?? shape.exportName ?? shape.name,
          },
          true,
        )
      },

      booleanOperate: (op) => {
        const file = get().activeFile()
        if (!file) return null
        const ids = get().mutableSelectedIds()
        if (ids.length < 2) return null
        const selected = file.shapes.filter((s) => ids.includes(s.id))
        const compound = booleanCompoundPath(selected, op)
        const id = nanoid(8)
        const result: Shape = {
          ...defaultShape("path"),
          id,
          name: `Boolean ${op}`,
          x: compound.x,
          y: compound.y,
          w: compound.w,
          h: compound.h,
          fill: selected[0]?.fill ?? "#ff3270",
          stroke: selected[0]?.stroke ?? "transparent",
          strokeWidth: selected[0]?.strokeWidth ?? 0,
          pathData: compound.pathData,
          booleanFillRule: op === "union" ? "nonzero" : "evenodd",
          booleanOp: op,
        }
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: [
                    ...f.shapes.filter((sh) => !ids.includes(sh.id)),
                    result,
                  ],
                }
              : f,
          ),
          selectedId: id,
          selectedIds: [id],
        }))
        return id
      },

      setMaskFromSelection: () => {
        const file = get().activeFile()
        if (!file) return
        const ids = get().mutableSelectedIds()
        if (ids.length < 2) return
        const [maskId, ...targets] = ids
        if (!maskId) return
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  updatedAt: Date.now(),
                  shapes: f.shapes.map((sh) => {
                    if (sh.id === maskId) return { ...sh, isMask: true }
                    if (targets.includes(sh.id)) return { ...sh, maskId }
                    return sh
                  }),
                }
              : f,
          ),
        }))
      },

      clearMask: (id) => {
        get().updateShape(id, { maskId: undefined, isMask: undefined }, true)
      },

      addPathPoint: (x, y, close = false) => {
        const file = get().activeFile()
        if (!file) return
        const selected = get().selectedShape()
        if (selected?.type === "path" && !selected.pathClosed) {
          const points = [...(selected.pathPoints ?? []), { x: x - selected.x, y: y - selected.y, kind: "line" as const }]
          const pathData = pointsToPath(points, close)
          get().updateShape(
            selected.id,
            {
              pathPoints: points,
              pathData,
              pathClosed: close,
              w: Math.max(8, ...points.map((p) => p.x), selected.w),
              h: Math.max(8, ...points.map((p) => p.y), selected.h),
            },
            true,
          )
          return
        }
        const id = get().addShape({
          type: "path",
          x,
          y,
          w: 8,
          h: 8,
          pathPoints: [{ x: 0, y: 0, kind: "line" }],
          pathData: "M0 0",
          pathClosed: false,
          fill: "transparent",
          stroke: "#ff3270",
          strokeWidth: 2,
        })
        get().select(id)
      },

      updatePathPoint: (shapeId, index, point) => {
        const file = get().activeFile()
        const shape = file?.shapes.find((s) => s.id === shapeId)
        if (!shape?.pathPoints) return
        const points = shape.pathPoints.map((p, i) =>
          i === index ? { ...p, ...point } : p,
        )
        get().updateShape(
          shapeId,
          {
            pathPoints: points,
            pathData: pointsToPath(points, shape.pathClosed ?? true),
          },
          true,
        )
      },

      setActiveBreakpoint: (bp) => {
        const file = get().activeFile()
        if (!file) return
        set((s) => ({
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? { ...f, activeBreakpoint: bp, updatedAt: Date.now() }
              : f,
          ),
        }))
      },

      addBreakpointFrame: (bp) => {
        const sizes = {
          desktop: { w: 1280, h: 800 },
          tablet: { w: 768, h: 1024 },
          mobile: { w: 390, h: 844 },
        }[bp]
        return (
          get().addBoard({
            name: `${bp} · ${sizes.w}×${sizes.h}`,
            w: sizes.w,
            h: sizes.h,
            fill: "#ffffff",
            breakpoint: bp,
          }) ?? ""
        )
      },

      importShapes: (shapes) => {
        const file = get().activeFile()
        if (!file || shapes.length === 0) return
        const withIds = shapes.map((s) => ({
          ...defaultShape(s.type),
          ...s,
          id: nanoid(8),
          name: s.name || s.type,
        }))
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id
              ? {
                  ...f,
                  shapes: [...f.shapes, ...withIds],
                  updatedAt: Date.now(),
                }
              : f,
          ),
          selectedIds: withIds.map((s) => s.id),
          selectedId: withIds[withIds.length - 1]?.id ?? null,
        }))
      },

      aiRenameLayers: () => {
        const file = get().activeFile()
        if (!file) return
        const shapes = aiRenameLayers(file.shapes)
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f,
          ),
        }))
      },

      aiFillCopy: () => {
        const file = get().activeFile()
        if (!file) return
        const ids = get().mutableSelectedIds()
        const shapes = aiFillCopy(file.shapes, ids)
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f,
          ),
        }))
      },

      aiLayoutBoard: () => {
        const board = get().activeBoard()
        const file = get().activeFile()
        if (!board || !file) return
        const shapes = aiAutoLayoutSelection(file.shapes, board.id)
        set((s) => ({
          past: pushPast(s.past, file.shapes),
          future: [],
          revision: s.revision + 1,
          files: s.files.map((f) =>
            f.id === file.id ? { ...f, shapes, updatedAt: Date.now() } : f,
          ),
        }))
      },

      aiInsertFromPrompt: (prompt) => {
        const partials = aiSuggestFromPrompt(prompt)
        get().importShapes(partials as Omit<Shape, "id">[])
      },

      activeFile: () => {
        const { files, activeFileId } = get()
        return files.find((f) => f.id === activeFileId) ?? null
      },

      selectedShape: () => {
        const file = get().activeFile()
        const { selectedId } = get()
        if (!file || !selectedId) return null
        return file.shapes.find((s) => s.id === selectedId) ?? null
      },

      activeBoard: () => {
        const file = get().activeFile()
        if (!file) return null
        const frames = file.shapes.filter((s) => s.type === "frame")
        if (file.activeBoardId) {
          const current = frames.find((s) => s.id === file.activeBoardId)
          if (current) return current
        }
        if (file.activeBreakpoint) {
          const match = frames.find((s) => s.breakpoint === file.activeBreakpoint)
          if (match) return match
        }
        return frames[0] ?? null
      },

      mutableSelectedIds: () => {
        const file = get().activeFile()
        const { selectedIds, selectedId } = get()
        const ids = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []
        if (!file) return []
        return ids.filter((id) => {
          const shape = file.shapes.find((s) => s.id === id)
          return shape && shape.type !== "frame"
        })
      },
}))
