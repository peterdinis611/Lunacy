"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Check,
  ChevronRight,
  Copy,
  ClipboardPaste,
  Expand,
  Eye,
  EyeOff,
  FileCode2,
  FileJson,
  FilePlus2,
  FlipHorizontal2,
  FlipVertical2,
  Fullscreen,
  Grid3x3,
  Group,
  History,
  ImageDown,
  ImagePlus,
  Keyboard,
  Layers,
  LayoutTemplate,
  Lock,
  Magnet,
  Maximize2,
  MessageSquare,
  PanelLeft,
  Pencil,
  PenTool,
  Play,
  RotateCw,
  Ruler,
  Scaling,
  Search,
  Share2,
  Sparkles,
  Type,
  Ungroup,
  Unlock,
  Upload,
  Users,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import { BOARD_PRESETS } from "@/lib/editor-presets"

type MenuId =
  | "file"
  | "edit"
  | "view"
  | "arrange"
  | "insert"
  | "help"
  | null

type MenuItem =
  | {
      type: "item"
      label: string
      shortcut?: string
      icon?: ReactNode
      disabled?: boolean
      danger?: boolean
      soon?: boolean
      onSelect: () => void
    }
  | { type: "sep" }
  | {
      type: "check"
      label: string
      checked: boolean
      shortcut?: string
      icon?: ReactNode
      onSelect: () => void
    }

function isMac() {
  if (typeof navigator === "undefined") return false
  return /Mac|iPhone|iPad/.test(navigator.platform)
}

function modKey() {
  return isMac() ? "⌘" : "Ctrl"
}

export function EditorMenu({
  onExport,
  onCopySvg,
  onPrint,
  onShare,
  onVersions,
  onComments,
  onTeams,
  onExportExtra,
  onPresent,
  onExportPack,
  onImportSvg,
  onFitBoard,
  onOpenShortcuts,
  onDuplicateFile,
  onRenameFile,
  onImportImage,
  onWhatsNew,
  exportBusy,
}: {
  onExport: (kind: "png" | "svg" | "json") => void
  onCopySvg: () => void
  onPrint: () => void
  onShare: () => void
  onVersions: () => void
  onComments: () => void
  onTeams: () => void
  onExportExtra: (
    kind: "pdf" | "batch" | "slices" | "css" | "tailwind" | "tokens",
  ) => void
  onPresent: () => void
  onExportPack: () => void
  onImportSvg: () => void
  onFitBoard: () => void
  onOpenShortcuts: () => void
  onDuplicateFile: () => void
  onRenameFile: () => void
  onImportImage: () => void
  onWhatsNew: () => void
  exportBusy: string | null
}) {
  const [open, setOpen] = useState<MenuId>(null)
  const [sizeOpen, setSizeOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const undo = useDesignStore((s) => s.undo)
  const redo = useDesignStore((s) => s.redo)
  const canUndo = useDesignStore((s) => s.past.length > 0)
  const canRedo = useDesignStore((s) => s.future.length > 0)
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedShape = useDesignStore((s) => s.selectedShape())
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const mutableSelectedIds = useDesignStore((s) => s.mutableSelectedIds)
  const duplicateSelection = useDesignStore((s) => s.duplicateSelection)
  const removeShape = useDesignStore((s) => s.removeShape)
  const copyStyle = useDesignStore((s) => s.copyStyle)
  const pasteStyle = useDesignStore((s) => s.pasteStyle)
  const styleClipboard = useDesignStore((s) => s.styleClipboard)
  const shapeClipboard = useDesignStore((s) => s.shapeClipboard)
  const copyShapes = useDesignStore((s) => s.copyShapes)
  const pasteShapes = useDesignStore((s) => s.pasteShapes)
  const groupSelected = useDesignStore((s) => s.groupSelected)
  const ungroupSelected = useDesignStore((s) => s.ungroupSelected)
  const createComponentFromSelection = useDesignStore(
    (s) => s.createComponentFromSelection,
  )
  const detachInstance = useDesignStore((s) => s.detachInstance)
  const booleanOperate = useDesignStore((s) => s.booleanOperate)
  const setMaskFromSelection = useDesignStore((s) => s.setMaskFromSelection)
  const addBoard = useDesignStore((s) => s.addBoard)
  const addBreakpointFrame = useDesignStore((s) => s.addBreakpointFrame)
  const setActiveBreakpoint = useDesignStore((s) => s.setActiveBreakpoint)
  const setTool = useDesignStore((s) => s.setTool)
  const bringToFront = useDesignStore((s) => s.bringToFront)
  const sendToBack = useDesignStore((s) => s.sendToBack)
  const bringForward = useDesignStore((s) => s.bringForward)
  const sendBackward = useDesignStore((s) => s.sendBackward)
  const setSidebarTab = useDesignStore((s) => s.setSidebarTab)
  const showGrid = useDesignStore((s) => s.showGrid)
  const toggleGrid = useDesignStore((s) => s.toggleGrid)
  const snapToGuides = useDesignStore((s) => s.snapToGuides)
  const toggleSnap = useDesignStore((s) => s.toggleSnap)
  const showRulers = useDesignStore((s) => s.showRulers)
  const toggleRulers = useDesignStore((s) => s.toggleRulers)
  const focusMode = useDesignStore((s) => s.focusMode)
  const toggleFocusMode = useDesignStore((s) => s.toggleFocusMode)
  const previewMode = useDesignStore((s) => s.previewMode)
  const togglePreviewMode = useDesignStore((s) => s.togglePreviewMode)
  const setZoom = useDesignStore((s) => s.setZoom)
  const zoomBy = useDesignStore((s) => s.zoomBy)
  const zoom = useDesignStore((s) => s.zoom)
  const select = useDesignStore((s) => s.select)
  const selectAll = useDesignStore((s) => s.selectAll)
  const flipShape = useDesignStore((s) => s.flipShape)
  const rotateShapeBy = useDesignStore((s) => s.rotateShapeBy)
  const toggleLock = useDesignStore((s) => s.toggleLock)
  const alignSelected = useDesignStore((s) => s.alignSelected)
  const distributeSelected = useDesignStore((s) => s.distributeSelected)
  const resizeBoard = useDesignStore((s) => s.resizeBoard)
  const addShape = useDesignStore((s) => s.addShape)

  const mod = modKey()
  const mutableIds = mutableSelectedIds()
  const canMutate =
    mutableIds.length > 0 && selectedShape?.type !== "frame"
  const canGroup = mutableIds.length >= 2
  const canUngroup = Boolean(
    selectedShape?.groupId ||
      mutableIds.some((id) => {
        const file = useDesignStore.getState().activeFile()
        return file?.shapes.find((s) => s.id === id)?.groupId
      }),
  )
  const canDistribute = mutableIds.length >= 3
  const primaryId = selectedId

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(null)
        setSizeOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null)
        setSizeOpen(false)
      }
    }
    window.addEventListener("mousedown", onDown)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("mousedown", onDown)
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  function enterFullscreen() {
    const el = document.documentElement
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.()
    } else {
      void document.exitFullscreen?.()
    }
  }

  const menus: { id: Exclude<MenuId, null>; label: string; items: MenuItem[] }[] =
    [
      {
        id: "file",
        label: "File",
        items: [
          {
            type: "item",
            label: "Back to files",
            onSelect: () => {
              window.location.href = "/workspace"
            },
          },
          {
            type: "item",
            label: "New design",
            icon: <FilePlus2 className="size-3.5" />,
            onSelect: () => {
              window.location.href = "/workspace"
            },
          },
          {
            type: "item",
            label: "Duplicate file",
            icon: <Copy className="size-3.5" />,
            onSelect: onDuplicateFile,
          },
          {
            type: "item",
            label: "Rename",
            icon: <Pencil className="size-3.5" />,
            onSelect: onRenameFile,
          },
          { type: "sep" },
          {
            type: "item",
            label: "Change page size",
            icon: <Scaling className="size-3.5" />,
            onSelect: () => setSizeOpen((v) => !v),
          },
          {
            type: "item",
            label: "Import image / SVG",
            icon: <ImagePlus className="size-3.5" />,
            onSelect: onImportImage,
          },
          { type: "sep" },
          {
            type: "item",
            label: exportBusy === "png" ? "Generating PNG…" : "Export PNG",
            icon: <ImageDown className="size-3.5" />,
            disabled: exportBusy !== null,
            onSelect: () => onExport("png"),
          },
          {
            type: "item",
            label: "Export SVG",
            icon: <FileCode2 className="size-3.5" />,
            disabled: exportBusy !== null,
            onSelect: () => onExport("svg"),
          },
          {
            type: "item",
            label: "Export JSON",
            shortcut: `${mod}E`,
            icon: <FileJson className="size-3.5" />,
            disabled: exportBusy !== null,
            onSelect: () => onExport("json"),
          },
          {
            type: "item",
            label: "Copy SVG",
            icon: <FileCode2 className="size-3.5" />,
            onSelect: onCopySvg,
          },
          {
            type: "item",
            label: "Print / PDF",
            icon: <ImageDown className="size-3.5" />,
            onSelect: onPrint,
          },
          {
            type: "item",
            label: "PDF preset",
            onSelect: () => onExportExtra("pdf"),
          },
          {
            type: "item",
            label: "Batch PNG+SVG+JSON",
            onSelect: () => onExportExtra("batch"),
          },
          {
            type: "item",
            label: "Export named slices",
            onSelect: () => onExportExtra("slices"),
          },
          {
            type: "item",
            label: "Copy CSS snippet",
            onSelect: () => onExportExtra("css"),
          },
          {
            type: "item",
            label: "Copy Tailwind snippet",
            onSelect: () => onExportExtra("tailwind"),
          },
          {
            type: "item",
            label: "Copy token CSS variables",
            onSelect: () => onExportExtra("tokens"),
          },
          {
            type: "item",
            label: "Download export pack",
            onSelect: onExportPack,
          },
          {
            type: "item",
            label: "Import SVG / Figma JSON",
            icon: <Upload className="size-3.5" />,
            onSelect: onImportSvg,
          },
          { type: "sep" },
          {
            type: "item",
            label: "Share link",
            icon: <Share2 className="size-3.5" />,
            onSelect: onShare,
          },
          {
            type: "item",
            label: "Teams & roles",
            icon: <Users className="size-3.5" />,
            onSelect: onTeams,
          },
          {
            type: "item",
            label: "Version history",
            icon: <History className="size-3.5" />,
            onSelect: onVersions,
          },
          {
            type: "item",
            label: "Comments",
            icon: <MessageSquare className="size-3.5" />,
            onSelect: onComments,
          },
          {
            type: "item",
            label: "Present prototype",
            icon: <Play className="size-3.5" />,
            onSelect: onPresent,
          },
        ],
      },
      {
        id: "edit",
        label: "Edit",
        items: [
          {
            type: "item",
            label: "Undo",
            shortcut: `${mod}Z`,
            disabled: !canUndo,
            onSelect: undo,
          },
          {
            type: "item",
            label: "Redo",
            shortcut: `${mod}⇧Z`,
            disabled: !canRedo,
            onSelect: redo,
          },
          { type: "sep" },
          {
            type: "item",
            label: "Copy",
            shortcut: `${mod}C`,
            icon: <Copy className="size-3.5" />,
            disabled: !canMutate,
            onSelect: copyShapes,
          },
          {
            type: "item",
            label: "Paste",
            shortcut: `${mod}V`,
            icon: <ClipboardPaste className="size-3.5" />,
            disabled: !shapeClipboard?.length,
            onSelect: pasteShapes,
          },
          {
            type: "item",
            label: "Duplicate",
            shortcut: `${mod}D`,
            disabled: !canMutate,
            onSelect: () => duplicateSelection(),
          },
          {
            type: "item",
            label: "Find",
            shortcut: `${mod}F`,
            icon: <Search className="size-3.5" />,
            onSelect: () => {
              setSidebarTab("search")
              requestAnimationFrame(() => {
                document
                  .querySelector<HTMLInputElement>("[data-editor-search-input]")
                  ?.focus()
              })
            },
          },
          { type: "sep" },
          {
            type: "item",
            label: "Copy style",
            shortcut: `${mod}⇧C`,
            disabled: !canMutate,
            onSelect: () => primaryId && copyStyle(primaryId),
          },
          {
            type: "item",
            label: "Paste style",
            shortcut: `${mod}⇧V`,
            disabled: !canMutate || !styleClipboard,
            onSelect: () => primaryId && pasteStyle(primaryId),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Group",
            shortcut: `${mod}G`,
            icon: <Group className="size-3.5" />,
            disabled: !canGroup,
            onSelect: groupSelected,
          },
          {
            type: "item",
            label: "Ungroup",
            shortcut: `${mod}⇧G`,
            icon: <Ungroup className="size-3.5" />,
            disabled: !canUngroup,
            onSelect: ungroupSelected,
          },
          {
            type: "item",
            label: "Create component",
            icon: <Sparkles className="size-3.5" />,
            disabled: !canMutate || mutableIds.length < 1,
            onSelect: () => createComponentFromSelection(),
          },
          {
            type: "item",
            label: "Detach instance",
            icon: <Ungroup className="size-3.5" />,
            disabled: !canMutate || !selectedShape?.instanceOf,
            onSelect: () => {
              if (primaryId) detachInstance(primaryId)
            },
          },
          { type: "sep" },
          {
            type: "item",
            label: "Boolean · Union",
            disabled: !canMutate || mutableIds.length < 2,
            onSelect: () => booleanOperate("union"),
          },
          {
            type: "item",
            label: "Boolean · Subtract",
            disabled: !canMutate || mutableIds.length < 2,
            onSelect: () => booleanOperate("subtract"),
          },
          {
            type: "item",
            label: "Boolean · Intersect",
            disabled: !canMutate || mutableIds.length < 2,
            onSelect: () => booleanOperate("intersect"),
          },
          {
            type: "item",
            label: "Use as mask",
            disabled: !canMutate || mutableIds.length < 2,
            onSelect: () => setMaskFromSelection(),
          },
          {
            type: "item",
            label: selectedShape?.locked ? "Unlock" : "Lock",
            icon: selectedShape?.locked ? (
              <Unlock className="size-3.5" />
            ) : (
              <Lock className="size-3.5" />
            ),
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && toggleLock(primaryId),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Rotate 90°",
            icon: <RotateCw className="size-3.5" />,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && rotateShapeBy(primaryId, 90),
          },
          {
            type: "item",
            label: "Flip horizontal",
            icon: <FlipHorizontal2 className="size-3.5" />,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && flipShape(primaryId, "x"),
          },
          {
            type: "item",
            label: "Flip vertical",
            icon: <FlipVertical2 className="size-3.5" />,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && flipShape(primaryId, "y"),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Select all on board",
            shortcut: `${mod}A`,
            onSelect: selectAll,
          },
          {
            type: "item",
            label: "Deselect",
            shortcut: "Esc",
            disabled: !selectedId && selectedIds.length === 0,
            onSelect: () => select(null),
          },
          {
            type: "item",
            label: "Delete",
            shortcut: "⌫",
            danger: true,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && removeShape(primaryId),
          },
        ],
      },
      {
        id: "view",
        label: "View",
        items: [
          {
            type: "item",
            label: "Fit canvas",
            shortcut: `${mod}1`,
            icon: <Maximize2 className="size-3.5" />,
            onSelect: onFitBoard,
          },
          {
            type: "item",
            label: "Zoom 100%",
            shortcut: `${mod}0`,
            onSelect: () => setZoom(1),
          },
          {
            type: "item",
            label: "Zoom in",
            shortcut: `${mod}+`,
            icon: <ZoomIn className="size-3.5" />,
            onSelect: () => zoomBy(0.1),
          },
          {
            type: "item",
            label: "Zoom out",
            shortcut: `${mod}-`,
            icon: <ZoomOut className="size-3.5" />,
            onSelect: () => zoomBy(-0.1),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Left panel",
            shortcut: "\\",
            icon: <PanelLeft className="size-3.5" />,
            onSelect: () => {
              void import("@/hooks/use-left-rail").then(({ toggleLeftRail }) =>
                toggleLeftRail(),
              )
            },
          },
          { type: "sep" },
          {
            type: "check",
            label: "Grid",
            checked: showGrid,
            shortcut: `${mod};`,
            icon: <Grid3x3 className="size-3" />,
            onSelect: toggleGrid,
          },
          {
            type: "check",
            label: "Smart guides",
            checked: snapToGuides,
            shortcut: `${mod}'`,
            icon: <Magnet className="size-3" />,
            onSelect: toggleSnap,
          },
          {
            type: "check",
            label: "Rulers",
            checked: showRulers,
            icon: <Ruler className="size-3" />,
            onSelect: toggleRulers,
          },
          { type: "sep" },
          {
            type: "item",
            label: "Full screen",
            icon: <Fullscreen className="size-3.5" />,
            onSelect: enterFullscreen,
          },
          {
            type: "check",
            label: "Hide UI / Focus",
            checked: focusMode,
            icon: focusMode ? <EyeOff className="size-3" /> : <Eye className="size-3" />,
            onSelect: toggleFocusMode,
          },
          {
            type: "check",
            label: "Preview (no grid or handles)",
            checked: previewMode,
            icon: <Expand className="size-3" />,
            onSelect: togglePreviewMode,
          },
          { type: "sep" },
          {
            type: "item",
            label: "Pen tool",
            icon: <PenTool className="size-3.5" />,
            onSelect: () => setTool("pen"),
          },
          {
            type: "item",
            label: "Inspect mode",
            icon: <Ruler className="size-3.5" />,
            onSelect: () => setTool("inspect"),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Add Desktop frame",
            onSelect: () => {
              addBreakpointFrame("desktop")
              setActiveBreakpoint("desktop")
            },
          },
          {
            type: "item",
            label: "Add Tablet frame",
            onSelect: () => {
              addBreakpointFrame("tablet")
              setActiveBreakpoint("tablet")
            },
          },
          {
            type: "item",
            label: "Add Mobile frame",
            onSelect: () => {
              addBreakpointFrame("mobile")
              setActiveBreakpoint("mobile")
            },
          },
          {
            type: "item",
            label: "Show all breakpoints",
            onSelect: () => setActiveBreakpoint(""),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Layers panel",
            shortcut: "L",
            icon: <Layers className="size-3.5" />,
            onSelect: () => setSidebarTab("layers"),
          },
          {
            type: "item",
            label: `Zoom ${Math.round(zoom * 100)}%`,
            disabled: true,
            onSelect: () => undefined,
          },
        ],
      },
      {
        id: "arrange",
        label: "Arrange",
        items: [
          {
            type: "item",
            label: "Bring to front",
            shortcut: `${mod}⇧↑`,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && bringToFront(primaryId),
          },
          {
            type: "item",
            label: "Bring forward",
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && bringForward(primaryId),
          },
          {
            type: "item",
            label: "Send backward",
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && sendBackward(primaryId),
          },
          {
            type: "item",
            label: "Send to back",
            shortcut: `${mod}⇧↓`,
            disabled: !canMutate || !primaryId,
            onSelect: () => primaryId && sendToBack(primaryId),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Align left",
            icon: <AlignStartVertical className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("left"),
          },
          {
            type: "item",
            label: "Align center (X)",
            icon: <AlignCenterVertical className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("centerX"),
          },
          {
            type: "item",
            label: "Align right",
            icon: <AlignEndVertical className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("right"),
          },
          {
            type: "item",
            label: "Align top",
            icon: <AlignStartHorizontal className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("top"),
          },
          {
            type: "item",
            label: "Align center (Y)",
            icon: <AlignCenterHorizontal className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("centerY"),
          },
          {
            type: "item",
            label: "Align bottom",
            icon: <AlignEndHorizontal className="size-3.5" />,
            disabled: !canMutate,
            onSelect: () => alignSelected("bottom"),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Distribute horizontally",
            disabled: !canDistribute,
            onSelect: () => distributeSelected("horizontal"),
          },
          {
            type: "item",
            label: "Distribute vertically",
            disabled: !canDistribute,
            onSelect: () => distributeSelected("vertical"),
          },
          { type: "sep" },
          {
            type: "item",
            label: "Group",
            icon: <Group className="size-3.5" />,
            disabled: !canGroup,
            onSelect: groupSelected,
          },
          {
            type: "item",
            label: "Ungroup",
            icon: <Ungroup className="size-3.5" />,
            disabled: !canUngroup,
            onSelect: ungroupSelected,
          },
          {
            type: "item",
            label: "Create component",
            icon: <Sparkles className="size-3.5" />,
            disabled: !canMutate || mutableIds.length < 1,
            onSelect: () => createComponentFromSelection(),
          },
          {
            type: "item",
            label: "Detach instance",
            icon: <Ungroup className="size-3.5" />,
            disabled: !canMutate || !selectedShape?.instanceOf,
            onSelect: () => {
              if (primaryId) detachInstance(primaryId)
            },
          },
        ],
      },
      {
        id: "insert",
        label: "Insert",
        items: [
          {
            type: "item",
            label: "Text",
            shortcut: "T",
            icon: <Type className="size-3.5" />,
            onSelect: () => {
              setSidebarTab("text")
              addShape({ type: "text" })
            },
          },
          {
            type: "item",
            label: "Shapes / elements",
            shortcut: "R",
            icon: <PanelLeft className="size-3.5" />,
            onSelect: () => setSidebarTab("elements"),
          },
          {
            type: "item",
            label: "Photo",
            icon: <ImagePlus className="size-3.5" />,
            onSelect: () => setSidebarTab("photos"),
          },
          {
            type: "item",
            label: "Icon",
            icon: <Sparkles className="size-3.5" />,
            onSelect: () => setSidebarTab("icons"),
          },
          {
            type: "item",
            label: "Upload file",
            icon: <Upload className="size-3.5" />,
            onSelect: () => setSidebarTab("uploads"),
          },
          { type: "sep" },
          {
            type: "item",
            label: "New board",
            icon: <LayoutTemplate className="size-3.5" />,
            onSelect: () => {
              addBoard()
              onFitBoard()
            },
          },
          {
            type: "item",
            label: "Board background",
            onSelect: () => setSidebarTab("background"),
          },
          {
            type: "item",
            label: "Brand kit",
            soon: true,
            disabled: true,
            onSelect: () => undefined,
          },
        ],
      },
      {
        id: "help",
        label: "Help",
        items: [
          {
            type: "item",
            label: "Keyboard shortcuts",
            shortcut: `${mod}/`,
            icon: <Keyboard className="size-3.5" />,
            onSelect: onOpenShortcuts,
          },
          {
            type: "item",
            label: "What's new",
            onSelect: onWhatsNew,
          },
          {
            type: "item",
            label: "Tip: Focus mode hides chrome",
            disabled: true,
            onSelect: () => undefined,
          },
        ],
      },
    ]

  return (
    <div ref={rootRef} className="editor-menu">
      {menus.map((menu) => {
        const isOpen = open === menu.id
        return (
          <div key={menu.id} className="editor-menu-slot">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-haspopup="menu"
              onClick={() => {
                setOpen(isOpen ? null : menu.id)
                if (menu.id !== "file") setSizeOpen(false)
              }}
              onMouseEnter={() => {
                if (open) setOpen(menu.id)
              }}
              className={["editor-menu-trigger", isOpen ? "is-open" : ""].join(
                " ",
              )}
            >
              {menu.label}
            </button>

            {isOpen ? (
              <div role="menu" className="editor-menu-panel">
                {menu.items.map((item, idx) => {
                  if (item.type === "sep") {
                    return (
                      <div key={`sep-${idx}`} className="editor-menu-sep" />
                    )
                  }

                  if (item.type === "check") {
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={item.checked}
                        onClick={() => {
                          item.onSelect()
                          setOpen(null)
                        }}
                        className="editor-menu-item"
                      >
                        <span className="editor-menu-ico">
                          {item.checked ? (
                            <Check className="size-3 text-[var(--accent-2)]" />
                          ) : (
                            item.icon ?? <span className="size-3.5" />
                          )}
                        </span>
                        <span className="editor-menu-label">{item.label}</span>
                        {item.shortcut ? (
                          <kbd className="editor-menu-kbd">{item.shortcut}</kbd>
                        ) : null}
                      </button>
                    )
                  }

                  if (item.label === "Back to files") {
                    return (
                      <Link
                        key={item.label}
                        href="/workspace"
                        role="menuitem"
                        onClick={() => setOpen(null)}
                        className="editor-menu-item"
                      >
                        <span className="editor-menu-ico">
                          <ChevronRight className="size-3.5 rotate-180" />
                        </span>
                        <span className="editor-menu-label">{item.label}</span>
                      </Link>
                    )
                  }

                  if (item.label === "Change page size") {
                    return (
                      <div key={item.label} className="relative">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => setSizeOpen((v) => !v)}
                          className="editor-menu-item"
                        >
                          <span className="editor-menu-ico">{item.icon}</span>
                          <span className="editor-menu-label">{item.label}</span>
                          <ChevronRight className="size-3.5 text-[var(--muted)]" />
                        </button>
                        {sizeOpen ? (
                          <div className="editor-menu-panel editor-menu-submenu">
                            {BOARD_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                className="editor-menu-item"
                                onClick={() => {
                                  resizeBoard(preset.w, preset.h)
                                  setSizeOpen(false)
                                  setOpen(null)
                                  requestAnimationFrame(() => onFitBoard())
                                }}
                              >
                                <span className="editor-menu-label">
                                  {preset.name}
                                </span>
                                <kbd className="editor-menu-kbd">
                                  {preset.w}×{preset.h}
                                </kbd>
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    )
                  }

                  return (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        item.onSelect()
                        if (item.label !== "Change page size") {
                          setOpen(null)
                          setSizeOpen(false)
                        }
                      }}
                      className={[
                        "editor-menu-item",
                        item.danger ? "is-danger" : "",
                      ].join(" ")}
                    >
                      <span className="editor-menu-ico">
                        {item.icon ?? <span className="size-3.5" />}
                      </span>
                      <span className="editor-menu-label">
                        {item.label}
                        {item.soon ? (
                          <em className="ml-1.5 not-italic text-[9px] uppercase tracking-wide text-[var(--muted)]">
                            soon
                          </em>
                        ) : null}
                      </span>
                      {item.shortcut ? (
                        <kbd className="editor-menu-kbd">{item.shortcut}</kbd>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
