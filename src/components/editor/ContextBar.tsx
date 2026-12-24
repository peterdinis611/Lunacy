"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Bold,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Droplet,
  Ellipsis,
  FlipHorizontal2,
  FlipVertical2,
  Italic,
  Layers,
  Lock,
  Minus,
  MoreHorizontal,
  Paintbrush,
  Plus,
  RotateCw,
  SquareRoundCorner,
  Sun,
  Trash2,
  Unlock,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import { BACKGROUND_GRADIENTS, COLOR_SWATCHES } from "@/lib/editor-presets"
import type { BlendMode } from "@/lib/types"
import { FontPicker } from "./FontPicker"
import { fontDisplayName } from "@/lib/google-fonts"

type OpenMenu =
  | "fill"
  | "board"
  | "stroke"
  | "opacity"
  | "radius"
  | "position"
  | "type"
  | "font"
  | "blend"
  | "more"
  | null

const BLEND_MODES: { id: BlendMode; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "multiply", label: "Multiply" },
  { id: "screen", label: "Screen" },
  { id: "overlay", label: "Overlay" },
  { id: "darken", label: "Darken" },
  { id: "lighten", label: "Lighten" },
  { id: "soft-light", label: "Soft Light" },
  { id: "hard-light", label: "Hard Light" },
  { id: "difference", label: "Difference" },
  { id: "exclusion", label: "Exclusion" },
]

function ChipButton({
  active,
  title,
  onClick,
  children,
  className = "",
}: {
  active?: boolean
  title?: string
  onClick?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={[
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs transition",
        active
          ? "bg-[var(--accent)]/15 text-[var(--accent)] ring-1 ring-[var(--accent)]/35"
          : "text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span className="mx-0.5 hidden h-5 w-px shrink-0 bg-[var(--line)] sm:block" />
}

export function ContextBar() {
  const shape = useDesignStore((s) => s.selectedShape())
  const board = useDesignStore((s) => s.activeBoard())
  const updateShape = useDesignStore((s) => s.updateShape)
  const removeShape = useDesignStore((s) => s.removeShape)
  const removeSelected = useDesignStore((s) => s.removeSelected)
  const duplicateSelection = useDesignStore((s) => s.duplicateSelection)
  const flipShape = useDesignStore((s) => s.flipShape)
  const copyStyle = useDesignStore((s) => s.copyStyle)
  const pasteStyle = useDesignStore((s) => s.pasteStyle)
  const styleClipboard = useDesignStore((s) => s.styleClipboard)
  const bringForward = useDesignStore((s) => s.bringForward)
  const sendBackward = useDesignStore((s) => s.sendBackward)
  const bringToFront = useDesignStore((s) => s.bringToFront)
  const sendToBack = useDesignStore((s) => s.sendToBack)
  const alignShape = useDesignStore((s) => s.alignShape)
  const setBoardBackground = useDesignStore((s) => s.setBoardBackground)
  const setSidebarTab = useDesignStore((s) => s.setSidebarTab)
  const selectedIds = useDesignStore((s) => s.selectedIds)
  const alignSelected = useDesignStore((s) => s.alignSelected)
  const distributeSelected = useDesignStore((s) => s.distributeSelected)
  const groupSelected = useDesignStore((s) => s.groupSelected)
  const ungroupSelected = useDesignStore((s) => s.ungroupSelected)
  const booleanOperate = useDesignStore((s) => s.booleanOperate)
  const file = useDesignStore((s) => s.activeFile())

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpenMenu(null)
  }, [shape?.id, selectedIds.join(",")])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    window.addEventListener("mousedown", close)
    return () => window.removeEventListener("mousedown", close)
  }, [])

  const toggle = (menu: OpenMenu) =>
    setOpenMenu((prev) => (prev === menu ? null : menu))

  const boardFillMenu = (menuKey: "fill" | "board" = "board") => (
    <div className="relative">
      <button
        type="button"
        onClick={() => toggle(menuKey)}
        className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 text-xs text-[var(--fg)] transition hover:border-[var(--line-strong)]"
        title="Board background"
      >
        <span
          className="size-4 shrink-0 rounded border border-white/20"
          style={{ background: board?.gradient ?? board?.fill ?? "#18181f" }}
        />
        <span>{menuKey === "board" ? "Board" : "Background"}</span>
        <ChevronDown className="size-3 opacity-60" />
      </button>
      {openMenu === menuKey && board ? (
        <div className="absolute left-0 top-10 z-40 w-72 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Board background
          </p>
          <div className="mb-3 grid grid-cols-4 gap-1.5">
            {BACKGROUND_GRADIENTS.slice(0, 8).map((bg) => (
              <button
                key={bg.id}
                type="button"
                title={bg.name}
                onClick={() => setBoardBackground(bg.fill, bg.gradient)}
                className={[
                  "h-8 rounded-md border transition hover:scale-[1.03]",
                  board.gradient === bg.gradient ||
                  (!board.gradient && !bg.gradient && board.fill === bg.fill)
                    ? "border-white ring-2 ring-[var(--accent)]"
                    : "border-white/15",
                ].join(" ")}
                style={{ background: bg.gradient ?? bg.fill }}
              />
            ))}
          </div>
          <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Solid color
          </p>
          <div className="grid grid-cols-8 gap-1.5">
            {COLOR_SWATCHES.filter((c) => c !== "transparent").map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBoardBackground(color, undefined)}
                className={[
                  "size-6 rounded-md border transition hover:scale-110",
                  board.fill === color && !board.gradient
                    ? "border-white ring-2 ring-[var(--accent)]"
                    : "border-white/15",
                ].join(" ")}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 py-2">
            <input
              type="color"
              value={
                board.fill?.startsWith("#") ? board.fill.slice(0, 7) : "#18181f"
              }
              onChange={(e) => setBoardBackground(e.target.value, undefined)}
              className="size-6 cursor-pointer rounded border-0 bg-transparent"
            />
            <span className="font-mono text-[11px] uppercase text-[var(--fg)]">
              {board.fill?.startsWith("#") ? board.fill.slice(0, 7) : board.fill}
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null)
              setSidebarTab("background")
            }}
            className="mt-2.5 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] py-1.5 text-[11px] font-medium text-[var(--fg)] hover:border-[var(--accent)]/50"
          >
            More v paneli Background →
          </button>
        </div>
      ) : null}
    </div>
  )

  const mutableIds = selectedIds.filter((id) => {
    const item = file?.shapes.find((s) => s.id === id)
    return item && item.type !== "frame"
  })

  if (mutableIds.length > 1) {
    const canDistribute = mutableIds.length >= 3
    const canUngroup = Boolean(
      file?.shapes.some((s) => mutableIds.includes(s.id) && s.groupId),
    )
    const chip =
      "inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-[11px] text-[var(--fg)] transition hover:border-[var(--line-strong)] disabled:opacity-40"
    return (
      <div
        ref={barRef}
        className="context-bar relative z-20 flex h-11 shrink-0 items-center gap-2 border-b border-[var(--line)] bg-[var(--panel)]/95 px-2 backdrop-blur-md sm:px-3"
      >
        <span className="rounded-md bg-[var(--ink)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] ring-1 ring-[var(--line)]">
          {mutableIds.length} layers
        </span>
        <Divider />
        <div className="context-bar-scroll scrollbar-thin flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
          <button type="button" title="Align left" className={chip} onClick={() => alignSelected("left")}>
            <AlignLeft className="size-3.5" />
          </button>
          <button type="button" title="Align center" className={chip} onClick={() => alignSelected("centerX")}>
            <AlignHorizontalJustifyCenter className="size-3.5" />
          </button>
          <button type="button" title="Align right" className={chip} onClick={() => alignSelected("right")}>
            <AlignRight className="size-3.5" />
          </button>
          <button type="button" title="Align top" className={chip} onClick={() => alignSelected("top")}>
            <AlignVerticalJustifyStart className="size-3.5" />
          </button>
          <button type="button" title="Align middle" className={chip} onClick={() => alignSelected("centerY")}>
            <AlignVerticalJustifyCenter className="size-3.5" />
          </button>
          <button type="button" title="Align bottom" className={chip} onClick={() => alignSelected("bottom")}>
            <AlignVerticalJustifyEnd className="size-3.5" />
          </button>
          <Divider />
          <button
            type="button"
            title="Distribute horizontally"
            className={chip}
            disabled={!canDistribute}
            onClick={() => distributeSelected("horizontal")}
          >
            Dist H
          </button>
          <button
            type="button"
            title="Distribute vertically"
            className={chip}
            disabled={!canDistribute}
            onClick={() => distributeSelected("vertical")}
          >
            Dist V
          </button>
          <Divider />
          <button type="button" title="Group" className={chip} onClick={() => groupSelected()}>
            Group
          </button>
          <button
            type="button"
            title="Ungroup"
            className={chip}
            disabled={!canUngroup}
            onClick={() => ungroupSelected()}
          >
            Ungroup
          </button>
          <Divider />
          <button type="button" title="Boolean union" className={chip} onClick={() => booleanOperate("union")}>
            Union
          </button>
          <button type="button" title="Boolean subtract" className={chip} onClick={() => booleanOperate("subtract")}>
            Subtract
          </button>
          <button type="button" title="Boolean intersect" className={chip} onClick={() => booleanOperate("intersect")}>
            Intersect
          </button>
          <Divider />
          <button type="button" title="Duplicate" className={chip} onClick={() => duplicateSelection()}>
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            title="Delete"
            className={chip}
            onClick={() => removeSelected()}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    )
  }

  if (!shape || shape.type === "frame") {
    return (
      <div
        ref={barRef}
        className="context-bar relative z-20 flex h-11 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--panel)]/95 px-3 backdrop-blur-md"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md bg-[var(--ink)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] ring-1 ring-[var(--line)]">
            Canvas
          </span>
          <Divider />
          {boardFillMenu("fill")}

          {board && (
            <button
              type="button"
              onClick={() => setSidebarTab("templates")}
              className="rounded-md bg-[var(--ink)] px-2 py-1.5 font-mono text-[11px] text-[var(--muted-foreground)] ring-1 ring-[var(--line)] transition hover:text-[var(--fg)] hover:ring-[var(--line-strong)]"
              title="Change size"
            >
              {Math.round(board.w)} × {Math.round(board.h)}
            </button>
          )}
        </div>

        <p className="hidden truncate text-[11px] text-[var(--muted)] lg:block">
          Select an element · Design/Layers panel on the right
        </p>
      </div>
    )
  }

  const isText = shape.type === "text"
  const isImage = shape.type === "image"
  const isLine = shape.type === "line"

  return (
    <div
      ref={barRef}
      className="context-bar relative z-20 flex h-11 shrink-0 items-center gap-2 border-b border-[var(--line)] bg-[var(--panel)]/95 px-2 backdrop-blur-md sm:px-3"
    >
      <div className="hidden min-w-0 shrink items-center gap-2 md:flex">
        <span
          className="max-w-[120px] truncate rounded-md bg-[var(--ink)] px-2 py-1 text-[11px] font-medium text-[var(--fg)] ring-1 ring-[var(--line)]"
          title={shape.name}
        >
          {shape.name}
        </span>
        <Divider />
        {boardFillMenu("board")}
        <Divider />
      </div>

      <div className="context-bar-scroll scrollbar-thin flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
        {!isImage && (
          <div className="relative shrink-0">
            <button
              type="button"
              title="Fill color"
              onClick={() => toggle("fill")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs text-[var(--fg)] transition hover:border-[var(--line-strong)]"
            >
              <span
                className="size-4 rounded border border-white/25"
                style={{
                  background:
                    shape.fill === "transparent"
                      ? "repeating-conic-gradient(#333 0% 25%, #1a1a22 0% 50%) 50% / 8px 8px"
                      : shape.fill,
                }}
              />
              <span className="hidden text-[11px] sm:inline">Farba</span>
            </button>
            {openMenu === "fill" && (
              <div className="absolute left-0 top-10 z-40 w-64 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Fill
                </p>
                <div className="grid grid-cols-8 gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={c}
                      onClick={() =>
                        updateShape(
                          shape.id,
                          isLine ? { fill: c, stroke: c } : { fill: c, gradient: undefined },
                          true,
                        )
                      }
                      className={[
                        "size-6 rounded-md border transition hover:scale-110",
                        shape.fill === c
                          ? "border-white ring-2 ring-[var(--accent)]"
                          : "border-white/15",
                      ].join(" ")}
                      style={{
                        background:
                          c === "transparent"
                            ? "repeating-conic-gradient(#333 0% 25%, #1a1a22 0% 50%) 50% / 8px 8px"
                            : c,
                      }}
                    />
                  ))}
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="color"
                    value={shape.fill.startsWith("#") ? shape.fill.slice(0, 7) : "#ff3270"}
                    onChange={(e) =>
                      updateShape(
                        shape.id,
                        isLine
                          ? { fill: e.target.value, stroke: e.target.value }
                          : { fill: e.target.value, gradient: undefined },
                      )
                    }
                    className="size-7 cursor-pointer rounded border border-[var(--line)] bg-transparent"
                  />
                  <input
                    value={shape.fill}
                    onChange={(e) => updateShape(shape.id, { fill: e.target.value })}
                    className="h-7 flex-1 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 font-mono text-[11px] text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {!isText && (
          <div className="relative shrink-0">
            <button
              type="button"
              title="Obrys"
              onClick={() => toggle("stroke")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs text-[var(--fg)] transition hover:border-[var(--line-strong)]"
            >
              <span
                className="size-3.5 rounded-full border-2"
                style={{
                  borderColor:
                    shape.stroke && shape.stroke !== "transparent"
                      ? shape.stroke
                      : "var(--muted)",
                }}
              />
              <span className="font-mono text-[11px]">{shape.strokeWidth}</span>
            </button>
            {openMenu === "stroke" && (
              <div className="absolute left-0 top-10 z-40 w-60 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                    Stroke width
                  </span>
                  <span className="font-mono text-[11px] text-[var(--fg)]">
                    {shape.strokeWidth} px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={16}
                  value={shape.strokeWidth}
                  onChange={(e) =>
                    updateShape(shape.id, {
                      strokeWidth: Number(e.target.value),
                      stroke:
                        shape.stroke === "transparent" ? "#f4f4f7" : shape.stroke,
                    })
                  }
                  className="mb-3 w-full accent-[var(--accent)]"
                />
                <div className="grid grid-cols-8 gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        updateShape(
                          shape.id,
                          {
                            stroke: c,
                            strokeWidth:
                              c === "transparent" ? 0 : Math.max(1, shape.strokeWidth),
                          },
                          true,
                        )
                      }
                      className="size-6 rounded-md border border-white/15 transition hover:scale-110"
                      style={{
                        background:
                          c === "transparent"
                            ? "repeating-conic-gradient(#333 0% 25%, #1a1a22 0% 50%) 50% / 8px 8px"
                            : c,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {isText && (
          <>
            <Divider />
            <div className="relative shrink-0">
              <button
                type="button"
                title="Google Fonts"
                onClick={() => toggle("font")}
                className="inline-flex h-8 max-w-[168px] items-center gap-1.5 truncate rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs text-[var(--fg)] transition hover:border-[var(--line-strong)]"
                style={{ fontFamily: shape.fontFamily ?? "var(--font-outfit), sans-serif" }}
              >
                <span className="truncate">{fontDisplayName(shape.fontFamily)}</span>
              </button>
              {openMenu === "font" && (
                <div className="absolute left-0 top-10 z-40 w-72 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
                  <FontPicker
                    compact
                    value={shape.fontFamily}
                    onChange={(fontFamily) => {
                      updateShape(shape.id, { fontFamily }, true)
                      setOpenMenu(null)
                    }}
                  />
                </div>
              )}
            </div>

            <div className="inline-flex h-8 shrink-0 items-center overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)]">
              <button
                type="button"
                title="Decrease font size"
                onClick={() =>
                  updateShape(
                    shape.id,
                    { fontSize: Math.max(10, (shape.fontSize ?? 28) - 2) },
                    true,
                  )
                }
                className="inline-flex size-7 items-center justify-center text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
              >
                <Minus className="size-3" />
              </button>
              <input
                type="number"
                aria-label="Font size"
                value={Math.round(shape.fontSize ?? 28)}
                onChange={(e) =>
                  updateShape(shape.id, {
                    fontSize: Math.max(8, Number(e.target.value) || 12),
                  })
                }
                className="w-11 bg-transparent text-center font-mono text-xs text-[var(--fg)] outline-none"
              />
              <button
                type="button"
                title="Increase font size"
                onClick={() =>
                  updateShape(
                    shape.id,
                    { fontSize: Math.min(200, (shape.fontSize ?? 28) + 2) },
                    true,
                  )
                }
                className="inline-flex size-7 items-center justify-center text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
              >
                <Plus className="size-3" />
              </button>
            </div>

            <ChipButton
              title="Bold"
              active={(shape.fontWeight ?? 600) >= 700}
              onClick={() =>
                updateShape(
                  shape.id,
                  { fontWeight: (shape.fontWeight ?? 600) >= 700 ? 400 : 700 },
                  true,
                )
              }
              className="size-8 justify-center px-0"
            >
              <Bold className="size-3.5" />
            </ChipButton>

            <ChipButton
              title="Italic"
              active={shape.fontStyle === "italic"}
              onClick={() =>
                updateShape(
                  shape.id,
                  { fontStyle: shape.fontStyle === "italic" ? "normal" : "italic" },
                  true,
                )
              }
              className="size-8 justify-center px-0"
            >
              <Italic className="size-3.5" />
            </ChipButton>

            <div className="inline-flex h-8 shrink-0 items-center rounded-lg border border-[var(--line)] bg-[var(--ink)] p-0.5">
              {(
                [
                  ["left", AlignLeft],
                  ["center", AlignCenter],
                  ["right", AlignRight],
                ] as const
              ).map(([align, Icon]) => (
                <button
                  key={align}
                  type="button"
                  title={`Align: ${align}`}
                  onClick={() => updateShape(shape.id, { textAlign: align }, true)}
                  className={[
                    "inline-flex size-6 items-center justify-center rounded-md transition",
                    (shape.textAlign ?? "left") === align
                      ? "bg-[var(--panel-2)] text-[var(--fg)]"
                      : "text-[var(--muted)] hover:text-[var(--fg)]",
                  ].join(" ")}
                >
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>

            <div className="relative shrink-0">
              <ChipButton title="Typografia" onClick={() => toggle("type")}>
                Aa
              </ChipButton>
              {openMenu === "type" && (
                <div className="absolute left-0 top-10 z-40 w-56 space-y-3 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
                  <label className="grid gap-1">
                    <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
                      Letter spacing
                    </span>
                    <input
                      type="range"
                      min={-4}
                      max={20}
                      step={0.5}
                      value={shape.letterSpacing ?? 0}
                      onChange={(e) =>
                        updateShape(shape.id, { letterSpacing: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </label>
                  <label className="grid gap-1">
                    <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
                      Line height
                    </span>
                    <input
                      type="range"
                      min={0.8}
                      max={2.4}
                      step={0.05}
                      value={shape.lineHeight ?? 1.2}
                      onChange={(e) =>
                        updateShape(shape.id, { lineHeight: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--accent)]"
                    />
                  </label>
                </div>
              )}
            </div>
          </>
        )}

        {(shape.type === "rect" || shape.type === "image") && (
          <div className="relative shrink-0">
            <ChipButton title="Zaoblenie rohov" onClick={() => toggle("radius")}>
              <SquareRoundCorner className="size-3.5" />
              <span className="font-mono text-[11px]">{shape.radius}</span>
            </ChipButton>
            {openMenu === "radius" && (
              <div className="absolute left-0 top-10 z-40 w-52 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
                <div className="mb-2 flex items-center justify-between text-[11px]">
                  <span className="text-[var(--muted)]">Zaoblenie</span>
                  <span className="font-mono">{shape.radius} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.min(100, shape.radius)}
                  onChange={(e) =>
                    updateShape(shape.id, { radius: Number(e.target.value) })
                  }
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            )}
          </div>
        )}

        <Divider />

        <div className="relative shrink-0">
          <ChipButton title="Opacity" onClick={() => toggle("opacity")}>
            <Droplet className="size-3.5" />
            <span className="font-mono text-[11px]">
              {Math.round(shape.opacity * 100)}%
            </span>
          </ChipButton>
          {openMenu === "opacity" && (
            <div className="absolute left-0 top-10 z-40 w-52 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="text-[var(--muted)]">Opacity</span>
                <span className="font-mono">{Math.round(shape.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={shape.opacity}
                onChange={(e) =>
                  updateShape(shape.id, { opacity: Number(e.target.value) })
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
          )}
        </div>

        <label
          title="Rotation (°)"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-1.5 text-xs text-[var(--muted)] hover:bg-[var(--panel-2)]"
        >
          <RotateCw className="size-3.5" />
          <input
            type="number"
            value={Math.round(shape.rotation ?? 0)}
            onChange={(e) =>
              updateShape(shape.id, { rotation: Number(e.target.value) || 0 })
            }
            className="w-10 bg-transparent font-mono text-[11px] text-[var(--fg)] outline-none"
          />
          <span className="text-[10px]">°</span>
        </label>

        {!isLine && (
          <ChipButton
            title="Shadow"
            active={Boolean(shape.shadow)}
            onClick={() => updateShape(shape.id, { shadow: !shape.shadow }, true)}
          >
            <Sun className="size-3.5" />
            <span className="hidden xl:inline">Shadow</span>
          </ChipButton>
        )}

        <div className="relative shrink-0">
          <ChipButton title="Position and alignment" onClick={() => toggle("position")}>
            <Layers className="size-3.5" />
            <span className="hidden sm:inline">Position</span>
          </ChipButton>
          {openMenu === "position" && (
            <div className="absolute left-0 top-10 z-40 w-64 space-y-3 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-3 shadow-2xl">
              <div>
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Poradie vrstiev
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => bringForward(shape.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-[11px] text-[var(--fg)] hover:bg-[var(--panel-2)]"
                  >
                    <ArrowUp className="size-3.5" /> Bring forward
                  </button>
                  <button
                    type="button"
                    onClick={() => sendBackward(shape.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-[11px] text-[var(--fg)] hover:bg-[var(--panel-2)]"
                  >
                    <ArrowDown className="size-3.5" /> Send backward
                  </button>
                  <button
                    type="button"
                    onClick={() => bringToFront(shape.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-[11px] text-[var(--fg)] hover:bg-[var(--panel-2)]"
                  >
                    <ArrowUpToLine className="size-3.5" /> Bring to front
                  </button>
                  <button
                    type="button"
                    onClick={() => sendToBack(shape.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-[11px] text-[var(--fg)] hover:bg-[var(--panel-2)]"
                  >
                    <ArrowDownToLine className="size-3.5" /> Send to back
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Align to canvas
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ["left", AlignHorizontalJustifyStart, "Left"],
                      ["centerX", AlignHorizontalJustifyCenter, "Stred H"],
                      ["right", AlignHorizontalJustifyEnd, "Vpravo"],
                      ["top", AlignVerticalJustifyStart, "Hore"],
                      ["centerY", AlignVerticalJustifyCenter, "Stred V"],
                      ["bottom", AlignVerticalJustifyEnd, "Dole"],
                    ] as const
                  ).map(([align, Icon, title]) => (
                    <button
                      key={align}
                      type="button"
                      title={title}
                      onClick={() => alignShape(shape.id, align)}
                      className="flex items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--ink)] py-1.5 text-[var(--fg)] hover:bg-[var(--panel-2)]"
                    >
                      <Icon className="size-3.5" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[var(--line)] pt-2.5">
                <label className="grid gap-1">
                  <span className="font-mono text-[9px] uppercase text-[var(--muted)]">W</span>
                  <input
                    type="number"
                    value={Math.round(shape.w)}
                    onChange={(e) =>
                      updateShape(shape.id, { w: Math.max(8, Number(e.target.value) || 8) })
                    }
                    className="h-7 rounded-md border border-[var(--line)] bg-[var(--ink)] px-2 font-mono text-xs text-[var(--fg)] outline-none"
                  />
                </label>
                <label className="grid gap-1">
                  <span className="font-mono text-[9px] uppercase text-[var(--muted)]">H</span>
                  <input
                    type="number"
                    value={Math.round(shape.h)}
                    onChange={(e) =>
                      updateShape(shape.id, { h: Math.max(4, Number(e.target.value) || 4) })
                    }
                    className="h-7 rounded-md border border-[var(--line)] bg-[var(--ink)] px-2 font-mono text-xs text-[var(--fg)] outline-none"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="relative shrink-0">
          <ChipButton
            title="More options"
            active={openMenu === "more" || openMenu === "blend"}
            onClick={() => toggle("more")}
            className="size-8 justify-center px-0"
          >
            <MoreHorizontal className="size-3.5" />
          </ChipButton>
          {openMenu === "more" && (
            <div className="absolute left-0 top-10 z-40 w-56 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-1.5 shadow-2xl sm:left-auto sm:right-0">
              <button
                type="button"
                onClick={() => flipShape(shape.id, "x")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)]"
              >
                <FlipHorizontal2 className="size-3.5 text-[var(--muted)]" />
                Flip horizontal
                <kbd className="ml-auto font-mono text-[10px] text-[var(--muted)]">F</kbd>
              </button>
              <button
                type="button"
                onClick={() => flipShape(shape.id, "y")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)]"
              >
                <FlipVertical2 className="size-3.5 text-[var(--muted)]" />
                Flip vertical
                <kbd className="ml-auto font-mono text-[10px] text-[var(--muted)]">⇧F</kbd>
              </button>
              <div className="my-1 h-px bg-[var(--line)]" />
              <button
                type="button"
                onClick={() => {
                  copyStyle(shape.id)
                  setOpenMenu(null)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)]"
              >
                <Paintbrush className="size-3.5 text-[var(--muted)]" />
                Copy style
              </button>
              <button
                type="button"
                disabled={!styleClipboard}
                onClick={() => {
                  pasteStyle(shape.id)
                  setOpenMenu(null)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)] disabled:opacity-35"
              >
                <ClipboardPaste className="size-3.5 text-[var(--muted)]" />
                Paste style
              </button>
              <div className="my-1 h-px bg-[var(--line)]" />
              <button
                type="button"
                onClick={() => toggle("blend")}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)]"
              >
                <Ellipsis className="size-3.5 text-[var(--muted)]" />
                Blend: {shape.blendMode ?? "normal"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("effects")
                  setOpenMenu(null)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--panel-2)]"
              >
                Effects and adjust →
              </button>
            </div>
          )}
          {openMenu === "blend" && (
            <div className="absolute left-0 top-10 z-40 w-44 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-1.5 shadow-2xl sm:left-auto sm:right-0">
              <button
                type="button"
                onClick={() => setOpenMenu("more")}
                className="mb-1 w-full rounded-lg px-2 py-1 text-left text-[10px] text-[var(--muted)] hover:bg-[var(--panel-2)]"
              >
                ← Undo
              </button>
              {BLEND_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    updateShape(shape.id, { blendMode: mode.id }, true)
                    setOpenMenu(null)
                  }}
                  className={[
                    "flex w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition",
                    (shape.blendMode ?? "normal") === mode.id
                      ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "text-[var(--fg)] hover:bg-[var(--panel-2)]",
                  ].join(" ")}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 border-l border-[var(--line)] pl-1.5 sm:pl-2">
        <ChipButton
          title="Duplicate (⌘D)"
          onClick={() => duplicateSelection()}
          className="size-8 justify-center px-0"
        >
          <Copy className="size-3.5" />
        </ChipButton>
        <ChipButton
          title={shape.locked ? "Unlock" : "Lock"}
          active={Boolean(shape.locked)}
          onClick={() => updateShape(shape.id, { locked: !shape.locked }, true)}
          className="size-8 justify-center px-0"
        >
          {shape.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
        </ChipButton>
        <button
          type="button"
          title="Delete (⌫)"
          onClick={() => removeShape(shape.id)}
          className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--accent)]/15 hover:text-[var(--accent)]"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
