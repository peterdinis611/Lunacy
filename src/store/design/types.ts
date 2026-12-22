import type {
  AutoLayout,
  Constraints,
  DesignFile,
  Shape,
  ShapeType,
  SidebarTab,
  StyleClipboard,
  TokenKind,
  Tool,
} from "@/lib/types"
import type { HistorySnapshot } from "./defaults"

export type DesignStore = {
  files: DesignFile[]
  activeFileId: string | null
  tool: Tool
  selectedId: string | null
  editingTextId: string | null
  sidebarTab: SidebarTab | null
  zoom: number
  panX: number
  panY: number
  followingPeerId: string | null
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
  setFollowingPeerId: (id: string | null) => void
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
    alignment: "left" | "centerX" | "right" | "top" | "centerY" | "bottom",
  ) => void
  alignSelected: (
    alignment: "left" | "centerX" | "right" | "top" | "centerY" | "bottom",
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
  addPage: (name?: string) => string | null
  setActivePage: (pageId: string) => void
  nestUnderParent: (childId: string, parentId: string) => void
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
    valueDark?: string
  }) => void
  setTokenMode: (mode: "light" | "dark") => void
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

  addPrototypeLink: (
    fromShapeId: string,
    toShapeId: string,
    label?: string,
    trigger?: "click" | "hover" | "delay",
    delayMs?: number,
  ) => string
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
    point: {
      x: number
      y: number
      cx?: number
      cy?: number
      cx2?: number
      cy2?: number
      kind?: "line" | "curve"
    },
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
