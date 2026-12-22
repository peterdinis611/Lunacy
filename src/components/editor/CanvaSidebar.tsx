"use client"

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import {
  ArrowRight,
  ChevronLeft,
  Heart,
  Hexagon,
  Image as ImageIcon,
  LayoutTemplate,
  MoreHorizontal,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  Search,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  SwatchBook,
  Trash2,
  Type,
  Upload,
  Accessibility,
  BookCopy,
  ScrollText,
  Variable,
  WandSparkles,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import {
  BOARD_PRESETS,
  COLOR_SWATCHES,
  DESIGN_TEMPLATES,
  EFFECT_PRESETS,
  ELEMENT_CATEGORIES,
  ELEMENT_LIBRARY,
  type ElementPreset,
} from "@/lib/editor-presets"
import type { Shape, SidebarTab } from "@/lib/types"
import { FontPicker } from "./FontPicker"
import { MediaBrowser } from "./MediaBrowser"
import { IconBrowser } from "./IconBrowser"
import { ColorHarmonies } from "./ColorHarmonies"
import { GradientBrowser } from "./GradientBrowser"
import { QuotesBrowser } from "./QuotesBrowser"
import { TokensPanel } from "./TokensPanel"
import { SearchReplacePanel } from "./SearchReplacePanel"
import { PrototypePanel } from "./PrototypePanel"
import { LibrariesPanel } from "./LibrariesPanel"
import { A11yPanel } from "./A11yPanel"
import { AiAssistPanel } from "./AiAssistPanel"
import { AuditPanel } from "./AuditPanel"
import { PanelResizeHandle } from "./PanelResizeHandle"
import { useResizablePanel } from "@/hooks/use-resizable-panel"
import { setLeftRailOpen, useLeftRail } from "@/hooks/use-left-rail"
import {
  listCustomTemplates,
  removeCustomTemplate,
  saveCustomTemplate,
  subscribeCustomTemplates,
  type CustomTemplate,
} from "@/lib/custom-templates"
import type { DesignTemplate } from "@/lib/editor-presets"

/** Primary rail — always visible. Secondary lives under “More”. */
const PRIMARY_NAV: {
  id: SidebarTab
  label: string
  icon: typeof Shapes
  hint?: string
}[] = [
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "elements", label: "Elements", icon: Shapes, hint: "R" },
  { id: "text", label: "Text", icon: Type, hint: "T" },
  { id: "photos", label: "Photos", icon: ImageIcon },
  { id: "uploads", label: "Upload", icon: Upload },
  { id: "search", label: "Search", icon: Search, hint: "⌘F" },
  { id: "brand", label: "Brand", icon: SwatchBook, hint: "B" },
  { id: "tokens", label: "Tokens", icon: Variable },
]

const MORE_NAV: {
  id: SidebarTab
  label: string
  icon: typeof Shapes
}[] = [
  { id: "icons", label: "Icons", icon: Sparkles },
  { id: "background", label: "Background", icon: Palette },
  { id: "effects", label: "Effects", icon: WandSparkles },
  { id: "adjust", label: "Adjust", icon: SlidersHorizontal },
  { id: "prototype", label: "Prototype", icon: Play },
  { id: "libraries", label: "Libraries", icon: BookCopy },
  { id: "a11y", label: "A11y", icon: Accessibility },
  { id: "ai", label: "AI", icon: Sparkles },
  { id: "audit", label: "Audit", icon: ScrollText },
]

const NAV_ITEMS = [...PRIMARY_NAV, ...MORE_NAV]

const GROUP_LABEL: Record<string, string> = {
  create: "Assets",
  style: "Style",
  structure: "Tools",
}

function groupForTab(tab: SidebarTab) {
  if (
    tab === "templates" ||
    tab === "elements" ||
    tab === "text" ||
    tab === "icons" ||
    tab === "photos" ||
    tab === "uploads" ||
    tab === "search"
  ) {
    return "create"
  }
  if (
    tab === "background" ||
    tab === "brand" ||
    tab === "tokens" ||
    tab === "effects" ||
    tab === "adjust"
  ) {
    return "style"
  }
  return "structure"
}

export function CanvaSidebar({ onFitBoard }: { onFitBoard: () => void }) {
  const sidebarTab = useDesignStore((s) => s.sidebarTab)
  const setSidebarTab = useDesignStore((s) => s.setSidebarTab)
  const file = useDesignStore((s) => s.activeFile())
  const board = useDesignStore((s) => s.activeBoard())
  const addShape = useDesignStore((s) => s.addShape)
  const updateShape = useDesignStore((s) => s.updateShape)
  const applyTemplate = useDesignStore((s) => s.applyTemplate)
  const setBoardBackground = useDesignStore((s) => s.setBoardBackground)
  const resizeBoard = useDesignStore((s) => s.resizeBoard)
  const selectedShape = useDesignStore((s) => s.selectedShape())
  const invertShapeColors = useDesignStore((s) => s.invertShapeColors)
  const desaturateShape = useDesignStore((s) => s.desaturateShape)

  const [uploads, setUploads] = useState<{ id: string; name: string; src: string; w: number; h: number }[]>([])
  const [moreOpen, setMoreOpen] = useState(false)
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lastDrawerTabRef = useRef<SidebarTab>("elements")
  const leftRail = useLeftRail()

  useEffect(() => {
    setCustomTemplates(listCustomTemplates())
    return subscribeCustomTemplates(() => {
      setCustomTemplates(listCustomTemplates())
    })
  }, [])
  const drawerResize = useResizablePanel({
    storageKey: "lunacy_left_drawer_w",
    defaultWidth: 300,
    minWidth: 240,
    maxWidth: 640,
    edge: "left",
  })

  const drawerOpen = Boolean(sidebarTab && sidebarTab !== "layers")

  useEffect(() => {
    if (sidebarTab && sidebarTab !== "layers") {
      lastDrawerTabRef.current = sidebarTab
      // Opening a panel should also uncollapse the rail.
      if (!leftRail.open) setLeftRailOpen(true)
    }
  }, [sidebarTab, leftRail.open])

  function ensureDrawerOpen() {
    if (!drawerOpen) {
      setSidebarTab(lastDrawerTabRef.current || "elements")
      setMoreOpen(false)
    }
  }

  function onLeftResizePointerDown(e: ReactPointerEvent<HTMLElement>) {
    ensureDrawerOpen()
    drawerResize.onResizePointerDown(e)
  }

  function applyBrandPalette(colors: string[]) {
    const [primary, secondary, accent] = colors
    if (!primary) return
    if (selectedShape && selectedShape.type !== "frame") {
      updateShape(
        selectedShape.id,
        {
          fill: primary,
          stroke: secondary ?? selectedShape.stroke,
          strokeWidth: secondary ? Math.max(selectedShape.strokeWidth || 0, 2) : selectedShape.strokeWidth,
          gradient: undefined,
        },
        true,
      )
    } else {
      setBoardBackground(
        primary,
        `linear-gradient(135deg, ${primary} 0%, ${secondary ?? primary} 55%, ${accent ?? primary} 100%)`,
      )
    }
  }

  function pickBrandColor(color: string) {
    if (selectedShape && selectedShape.type !== "frame") {
      updateShape(selectedShape.id, { fill: color, gradient: undefined }, true)
    } else {
      setBoardBackground(color, undefined)
    }
  }

  function insertElement(preset: ElementPreset) {
    const shapes = file?.shapes ?? []
    const stagger = (shapes.length % 6) * 14
    const boundsW = Math.max(
      ...preset.shapes.map((s) => (s.x ?? 0) + (s.w ?? 120)),
      80,
    )
    const boundsH = Math.max(
      ...preset.shapes.map((s) => (s.y ?? 0) + (s.h ?? 80)),
      80,
    )
    const originX = board
      ? Math.round(board.x + (board.w - boundsW) / 2 + stagger - 28)
      : 160
    const originY = board
      ? Math.round(board.y + (board.h - boundsH) / 2 + stagger - 28)
      : 160

    for (const part of preset.shapes) {
      addShape({
        ...part,
        x: originX + (part.x ?? 0),
        y: originY + (part.y ?? 0),
      })
    }
  }

  function elementPreview(preset: ElementPreset) {
    const color = preset.previewColor ?? "#f4f4f7"
    switch (preset.preview) {
      case "swatch":
        if (preset.id === "circle" || preset.id === "oval" || preset.id === "blob" || preset.id === "spotlight") {
          return (
            <div
              className={preset.id === "oval" ? "h-4 w-7 rounded-full" : "size-7 rounded-full"}
              style={{ backgroundColor: color }}
            />
          )
        }
        if (preset.id === "triangle") {
          return (
            <svg viewBox="0 0 32 32" className="size-7">
              <polygon points="16,3 30,28 2,28" fill={color} />
            </svg>
          )
        }
        if (preset.id === "star") {
          return <Star className="size-7" fill={color} color={color} />
        }
        if (preset.id === "hex") {
          return <Hexagon className="size-7" fill={color} color={color} />
        }
        if (preset.id === "diamond") {
          return <div className="size-5 rotate-45" style={{ backgroundColor: color }} />
        }
        if (preset.id === "arrow") {
          return <ArrowRight className="size-7" color={color} />
        }
        if (preset.id === "heart") {
          return <Heart className="size-7" fill={color} color={color} />
        }
        if (preset.id === "rounded" || preset.id === "capsule") {
          return (
            <div
              className={preset.id === "capsule" ? "h-4 w-8 rounded-full" : "size-7 rounded-lg"}
              style={{ backgroundColor: color }}
            />
          )
        }
        return <div className="size-7" style={{ backgroundColor: color }} />
      case "ring":
        return (
          <div
            className="size-7 rounded-full border-[3px]"
            style={{ borderColor: color }}
          />
        )
      case "line":
        return <div className="h-1 w-8 rounded-full" style={{ backgroundColor: color }} />
      case "pill":
        return (
          <span
            className="rounded-full px-2.5 py-0.5 text-[9px] font-bold text-white"
            style={{ backgroundColor: color }}
          >
            {preset.previewLabel ?? preset.label}
          </span>
        )
      case "card":
        return (
          <span
            className="rounded-md border px-2.5 py-1 text-[9px] font-medium text-[var(--fg)]"
            style={{ borderColor: color, backgroundColor: "#1c1c26" }}
          >
            {preset.label}
          </span>
        )
      case "avatar":
        return (
          <span
            className="size-7 rounded-full border-2 border-white/70"
            style={{ backgroundColor: color }}
          />
        )
      case "icon":
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preset.shapes[0]?.src}
            alt=""
            className="size-6 object-contain"
          />
        )
      case "text":
        return (
          <span className="font-mono text-[11px] font-bold" style={{ color }}>
            {preset.previewLabel ?? preset.label}
          </span>
        )
      default:
        return <Shapes className="size-5 text-[var(--muted)]" />
    }
  }

  function handleUploadFiles(list: FileList | null) {
    if (!list) return
    Array.from(list).forEach((raw) => {
      if (!raw.type.startsWith("image/")) return
      const reader = new FileReader()
      reader.onload = () => {
        const src = String(reader.result ?? "")
        const img = new window.Image()
        img.onload = () => {
          const maxDim = 320
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
          const w = Math.round(img.width * scale)
          const h = Math.round(img.height * scale)
          setUploads((prev) => [
            { id: `${Date.now()}-${raw.name}`, name: raw.name, src, w, h },
            ...prev,
          ])
          addShape({
            type: "image",
            name: raw.name.replace(/\.[^.]+$/, ""),
            src,
            w,
            h,
            fill: "transparent",
            radius: 8,
          })
        }
        img.src = src
      }
      reader.readAsDataURL(raw)
    })
  }

  function onTabClick(id: SidebarTab) {
    setSidebarTab(sidebarTab === id ? null : id)
  }

  const moreActive = MORE_NAV.some((item) => item.id === sidebarTab)

  if (!leftRail.open) {
    return (
      <div className="editor-left-chrome relative z-20 flex h-full shrink-0 select-none">
        <button
          type="button"
          title="Open left panel (\\)"
          aria-label="Open left panel"
          aria-expanded={false}
          onClick={() => leftRail.setOpen(true)}
          className="editor-rail-reopen group flex h-full w-5 flex-col items-center justify-center border-r border-[var(--line)] bg-[#0e0e13] text-[var(--muted)] transition hover:w-7 hover:bg-[var(--panel)] hover:text-[var(--fg)]"
        >
          <PanelLeftOpen className="size-3.5 opacity-70 transition group-hover:opacity-100" />
        </button>
      </div>
    )
  }

  return (
    <div
      className={[
        "editor-left-chrome relative flex h-full shrink-0 select-none",
        drawerResize.dragging ? "is-resizing" : "",
      ].join(" ")}
    >
      <nav
        aria-label="Editor categories"
        className="editor-rail editor-rail-in scrollbar-thin relative z-0 flex w-[5.25rem] flex-col gap-0.5 overflow-y-auto border-r border-[var(--line)] bg-[#0e0e13] px-1 py-2"
      >
        {PRIMARY_NAV.map(({ id, label, icon: Icon, hint }) => {
          const active = sidebarTab === id
          return (
            <button
              key={id}
              type="button"
              title={hint ? `${label} (${hint})` : label}
              onClick={() => {
                setMoreOpen(false)
                onTabClick(id)
              }}
              data-active={active ? "true" : undefined}
              className={[
                "editor-rail-btn group relative flex w-full flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[9px] leading-tight font-medium",
                active
                  ? "bg-[var(--panel-2)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--fg)]",
              ].join(" ")}
            >
              {active && (
                <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-[var(--accent)]" />
              )}
              <Icon
                className={[
                  "size-4 transition",
                  active
                    ? "text-[var(--accent)]"
                    : "text-[var(--muted)] group-hover:text-[var(--fg)]",
                ].join(" ")}
                strokeWidth={active ? 2.25 : 1.8}
              />
              <span className="max-w-full px-0.5 text-center leading-tight">{label}</span>
            </button>
          )
        })}

        <div className="mx-2 my-1 h-px bg-[var(--line)]" />

        <div className="relative">
          <button
            type="button"
            title="More panels"
            onClick={() => setMoreOpen((v) => !v)}
            data-active={moreActive || moreOpen ? "true" : undefined}
            className={[
              "editor-rail-btn flex w-full flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[9px] font-medium",
              moreActive || moreOpen
                ? "bg-[var(--panel-2)] text-[var(--fg)]"
                : "text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--fg)]",
            ].join(" ")}
          >
            <MoreHorizontal className="size-4" />
            <span>More</span>
          </button>
          {moreOpen && (
            <div className="absolute top-0 left-[calc(100%+6px)] z-50 w-44 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-1.5 shadow-2xl">
              {MORE_NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSidebarTab(id)
                    setMoreOpen(false)
                  }}
                  className={[
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px]",
                    sidebarTab === id
                      ? "bg-[var(--accent)]/15 text-[var(--fg)]"
                      : "text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]",
                  ].join(" ")}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto border-t border-[var(--line)] pt-1">
          <button
            type="button"
            title="Close left panel (\\)"
            aria-label="Close left panel"
            aria-expanded={true}
            onClick={() => {
              setMoreOpen(false)
              setSidebarTab(null)
              leftRail.setOpen(false)
            }}
            className="editor-rail-btn flex w-full flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[9px] font-medium text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--fg)]"
          >
            <PanelLeftClose className="size-4" />
            <span>Collapse</span>
          </button>
        </div>
      </nav>

      {drawerOpen && sidebarTab ? (
        <aside
          className={[
            "editor-drawer relative z-0 flex h-full min-w-0 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--panel)]",
            drawerResize.dragging ? "is-resizing" : "",
          ].join(" ")}
          style={{ width: drawerResize.width }}
        >
          <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2">
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {GROUP_LABEL[groupForTab(sidebarTab)]}
              </p>
              <h2 className="truncate text-[13px] font-semibold tracking-tight text-[var(--fg)]">
                {NAV_ITEMS.find((t) => t.id === sidebarTab)?.label}
              </h2>
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                title="Wider panel"
                onClick={() =>
                  drawerResize.setTo(Math.min(640, drawerResize.width + 80))
                }
                className="inline-flex h-7 items-center rounded-md px-1.5 font-mono text-[10px] text-[var(--muted)] transition hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
              >
                ↔
              </button>
              <button
                type="button"
                title="Collapse panel"
                onClick={() => setSidebarTab(null)}
                className="inline-flex size-7 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          </div>

          <div className="scrollbar-thin flex-1 overflow-y-auto p-2.5" key={sidebarTab}>
            {sidebarTab === "templates" && (
              <div className="space-y-4">
                <div>
                  <button
                    type="button"
                    disabled={!file || (file.shapes?.length ?? 0) === 0}
                    onClick={() => {
                      if (!file) return
                      const name =
                        window.prompt(
                          "Template name",
                          file.name || "My template",
                        )?.trim() || "My template"
                      const saved = saveCustomTemplate({
                        name,
                        shapes: file.shapes,
                      })
                      if (saved) setCustomTemplates(listCustomTemplates())
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--accent)]/50 bg-[var(--accent)]/8 px-2.5 py-2 text-[11px] font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)]/14 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="size-3.5 text-[var(--accent)]" />
                    Save current board as template
                  </button>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
                    Saves layers from this file so you can reuse them later.
                  </p>
                </div>

                {customTemplates.length > 0 ? (
                  <div>
                    <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      My templates
                    </p>
                    <div className="editor-stagger grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-1.5">
                      {customTemplates.map((tpl) => (
                        <div
                          key={tpl.id}
                          className="editor-tpl-card group relative overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              applyTemplate(tpl.shapes)
                              requestAnimationFrame(onFitBoard)
                            }}
                            className="w-full text-left hover:border-[var(--accent)]/60"
                          >
                            <div
                              className="relative flex h-16 flex-col justify-end p-2"
                              style={{ background: tpl.previewBg }}
                            >
                              <span className="mb-0.5 w-fit rounded bg-black/40 px-1 py-px font-mono text-[7px] font-semibold uppercase tracking-wider text-[var(--accent-2)]">
                                Custom
                              </span>
                              <p className="line-clamp-2 text-[10px] leading-tight font-bold text-white drop-shadow-sm">
                                {tpl.name}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            title="Delete template"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeCustomTemplate(tpl.id)
                              setCustomTemplates(listCustomTemplates())
                            }}
                            className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-md bg-black/55 text-white/70 opacity-0 transition group-hover:opacity-100 hover:bg-[var(--accent)] hover:text-white"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div>
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Ready-made templates
                  </p>
                  <div className="editor-stagger grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-1.5">
                    {DESIGN_TEMPLATES.map((tpl: DesignTemplate) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          applyTemplate(tpl.shapes)
                          requestAnimationFrame(onFitBoard)
                        }}
                        className="editor-tpl-card group overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)] text-left hover:border-[var(--accent)]/60"
                      >
                        <div
                          className="relative flex h-16 flex-col justify-end p-2"
                          style={{ background: tpl.previewBg }}
                        >
                          <span
                            className="mb-0.5 w-fit rounded px-1 py-px font-mono text-[7px] font-semibold uppercase tracking-wider"
                            style={{
                              background: tpl.previewDarkText
                                ? "rgba(20,20,26,0.12)"
                                : "rgba(0,0,0,0.4)",
                              color: tpl.previewDarkText
                                ? "#14141a"
                                : tpl.previewAccent,
                            }}
                          >
                            {tpl.category}
                          </span>
                          <p
                            className={[
                              "line-clamp-2 text-[10px] leading-tight font-bold",
                              tpl.previewDarkText
                                ? "text-[#14141a]"
                                : "text-white drop-shadow-sm",
                            ].join(" ")}
                          >
                            {tpl.name}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Canvas size
                  </p>
                  <div className="editor-stagger grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-1.5">
                    {BOARD_PRESETS.map((p) => {
                      const active = board?.w === p.w && board?.h === p.h
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            resizeBoard(p.w, p.h)
                            requestAnimationFrame(onFitBoard)
                          }}
                          className={[
                            "rounded-lg border px-2 py-1.5 text-left transition",
                            active
                              ? "border-[var(--accent)] bg-[var(--accent)]/12"
                              : "border-[var(--line)] bg-[var(--ink)] hover:border-[var(--line-strong)] hover:bg-[var(--panel-2)]",
                          ].join(" ")}
                        >
                          <p className="truncate text-[10px] font-semibold text-[var(--fg)]">
                            {p.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                            {p.w} × {p.h}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {sidebarTab === "elements" && (
              <div className="space-y-5">
                {ELEMENT_CATEGORIES.map((category) => {
                  const items = ELEMENT_LIBRARY.filter((el) => el.category === category.id)
                  if (items.length === 0) return null
                  const isGrid =
                    category.id === "shapes" ||
                    category.id === "media" ||
                    category.id === "badges"
                  return (
                    <div key={category.id}>
                      <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        {category.label}
                      </p>
                      {isGrid ? (
                        <div className="editor-stagger grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
                          {items.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              title={preset.label}
                              onClick={() => insertElement(preset)}
                              className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--ink)] px-1 text-[10px] text-[var(--muted)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)] hover:text-[var(--fg)] hover:scale-[1.02] active:scale-[0.98]"
                            >
                              {elementPreview(preset)}
                              <span className="truncate">{preset.label}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="editor-stagger grid gap-2">
                          {items.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => insertElement(preset)}
                              className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2.5 transition hover:border-[var(--accent)]/50 hover:translate-x-0.5"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                {elementPreview(preset)}
                                <span className="truncate text-[11px] font-medium text-[var(--fg)]">
                                  {preset.label}
                                </span>
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
                                + Add
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {sidebarTab === "text" && (
              <div className="space-y-5">
                <div>
                  <FontPicker
                    value={
                      selectedShape?.type === "text"
                        ? selectedShape.fontFamily
                        : undefined
                    }
                    onChange={(fontFamily) => {
                      if (selectedShape?.type === "text") {
                        updateShape(selectedShape.id, { fontFamily }, true)
                      } else {
                        addShape({
                          type: "text",
                          name: "Text",
                          text: "New text",
                          fontFamily,
                          w: 320,
                          h: 56,
                          fontSize: 32,
                          fontWeight: 600,
                          fill: "#f4f4f7",
                        })
                      }
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      addShape({
                        type: "text",
                        name: "Nadpis",
                        text: "Add a bold headline",
                        w: 440,
                        h: 72,
                        fontSize: 48,
                        fontWeight: 700,
                        fill: "#f4f4f7",
                        lineHeight: 1.1,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3.5 py-3 text-left text-xl font-bold text-[var(--fg)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
                  >
                    Add headline
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addShape({
                        type: "text",
                        name: "Podnadpis",
                        text: "Supporting subhead",
                        w: 360,
                        h: 48,
                        fontSize: 28,
                        fontWeight: 600,
                        fill: "#d4d4dc",
                      })
                    }
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3.5 py-2.5 text-left text-base font-semibold text-[var(--fg)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
                  >
                    Add subhead
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addShape({
                        type: "text",
                        name: "Odsek",
                        text: "Short descriptive copy that supports the main message of your visual.",
                        w: 340,
                        h: 72,
                        fontSize: 16,
                        fontWeight: 400,
                        fill: "#b4b4c2",
                        lineHeight: 1.45,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3.5 py-2 text-left text-xs text-[var(--muted-foreground)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
                  >
                    Add body text
                  </button>
                </div>

                <div>
                  <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Style presets
                  </p>
                  <div className="grid gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        addShape({
                          type: "text",
                          name: "Editorial Serif",
                          text: "Modern\nTypography",
                          w: 340,
                          h: 120,
                          fontSize: 44,
                          fontFamily: "Georgia, 'Times New Roman', serif",
                          fontStyle: "italic",
                          fontWeight: 400,
                          fill: "#f5efe6",
                          lineHeight: 1.15,
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
                    >
                      <p
                        className="text-xl italic text-[#f5efe6]"
                        style={{ fontFamily: "Georgia, serif" }}
                      >
                        Modern Typography
                      </p>
                      <span className="font-mono text-[9px] text-[var(--muted)]">
                        Editorial · Serif Italic
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        addShape({
                          type: "text",
                          name: "Mono label",
                          text: "OPEN DESIGN · 2026",
                          w: 280,
                          h: 32,
                          fontSize: 14,
                          fontFamily: "var(--font-plex), monospace",
                          fontWeight: 600,
                          letterSpacing: 2.5,
                          fill: "#31efb8",
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
                    >
                      <p className="font-mono text-xs font-semibold tracking-[0.18em] text-[#31efb8]">
                        OPEN DESIGN · 2026
                      </p>
                      <span className="font-mono text-[9px] text-[var(--muted)]">
                        Mono Kicker · Mint
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        addShape({
                          type: "text",
                          name: "Large number",
                          text: "99%",
                          w: 220,
                          h: 96,
                          fontSize: 82,
                          fontWeight: 800,
                          fill: "#ff3270",
                          lineHeight: 1,
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
                    >
                      <p className="text-3xl font-extrabold leading-none text-[#ff3270]">
                        99%
                      </p>
                      <span className="font-mono text-[9px] text-[var(--muted)]">
                        Display Metrika
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        addShape({
                          type: "text",
                          name: "Outline headline",
                          text: "OUTLINE",
                          w: 360,
                          h: 72,
                          fontSize: 52,
                          fontWeight: 800,
                          fill: "transparent",
                          stroke: "#f4f4f7",
                          strokeWidth: 0,
                          letterSpacing: 4,
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
                    >
                      <p className="text-xl font-extrabold tracking-[0.2em] text-transparent [text-shadow:0_0_0_#f4f4f7]">
                        OUTLINE
                      </p>
                      <span className="font-mono text-[9px] text-[var(--muted)]">
                        Wide Tracking · Display
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        addShape({
                          type: "text",
                          name: "Quote badge",
                          text: '"Less, but better."',
                          w: 320,
                          h: 56,
                          fontSize: 22,
                          fontFamily: "Georgia, 'Times New Roman', serif",
                          fontStyle: "italic",
                          fontWeight: 400,
                          fill: "#ffb020",
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3 text-left transition hover:border-[var(--accent)]/50"
                    >
                      <p
                        className="text-sm italic text-[#ffb020]"
                        style={{ fontFamily: "Georgia, serif" }}
                      >
                        "Less, but better."
                      </p>
                      <span className="font-mono text-[9px] text-[var(--muted)]">
                        Quote · Amber
                      </span>
                    </button>
                  </div>
                </div>

                <QuotesBrowser
                  onInsert={(quote) => {
                    const text = `„${quote.text}“`
                    const author = `— ${quote.author}`
                    addShape({
                      type: "text",
                      name: "Quote",
                      text: `${text}\n${author}`,
                      w: Math.min(420, 48 + text.length * 7),
                      h: 96,
                      fontSize: 20,
                      fontFamily: "Georgia, 'Times New Roman', serif",
                      fontStyle: "italic",
                      fontWeight: 400,
                      fill: "#ffb020",
                      lineHeight: 1.35,
                    })
                  }}
                />
              </div>
            )}

            {sidebarTab === "background" && (
              <div className="space-y-5">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Current background
                  </p>
                  <div
                    className="mb-2 h-16 w-full rounded-lg border border-white/10"
                    style={{
                      background: board?.gradient ?? board?.fill ?? "#18181f",
                    }}
                  />
                  <p className="font-mono text-[10px] text-[var(--fg)]">
                    {board?.gradient ? "Gradient" : board?.fill ?? "—"}
                  </p>
                </div>

                <GradientBrowser
                  activeCss={board?.gradient}
                  onPick={({ fill, gradient }) =>
                    setBoardBackground(fill, gradient)
                  }
                />

                <div>
                  <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Solid colors
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {COLOR_SWATCHES.filter((c) => c !== "transparent").map((color) => (
                      <button
                        key={color}
                        type="button"
                        title={color}
                        onClick={() => setBoardBackground(color, undefined)}
                        className={[
                          "aspect-square rounded-lg border transition hover:scale-105",
                          board?.fill === color && !board?.gradient
                            ? "border-white ring-2 ring-[var(--accent)]"
                            : "border-white/15",
                        ].join(" ")}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                    Custom color
                  </p>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-xs text-[var(--fg)]">
                    <input
                      type="color"
                      value={board?.fill?.startsWith("#") ? board.fill.slice(0, 7) : "#18181f"}
                      onChange={(e) => setBoardBackground(e.target.value, undefined)}
                      className="size-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="font-mono text-[11px] uppercase">
                      {board?.fill?.startsWith("#")
                        ? board.fill.slice(0, 7)
                        : (board?.fill ?? "#18181f")}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {sidebarTab === "icons" && (
              <IconBrowser
                onInsertSvgIcon={({ name, svgUrl }) =>
                  addShape({
                    type: "image",
                    name,
                    src: svgUrl,
                    w: 72,
                    h: 72,
                    fill: "transparent",
                    radius: 0,
                  })
                }
                onInsertEmoji={({ label, emoji }) =>
                  addShape({
                    type: "text",
                    name: label,
                    text: emoji,
                    w: 84,
                    h: 84,
                    fontSize: 56,
                    fontWeight: 400,
                    fill: "#f4f4f7",
                    textAlign: "center",
                    lineHeight: 1,
                  })
                }
              />
            )}

            {sidebarTab === "photos" && (
              <MediaBrowser
                onInsertImage={({ name, src, w, h }) =>
                  addShape({
                    type: "image",
                    name,
                    src,
                    w,
                    h,
                    fill: "transparent",
                    radius: 8,
                  })
                }
              />
            )}

            {sidebarTab === "adjust" && (
              <div className="space-y-4">
                {!selectedShape || selectedShape.type === "frame" ? (
                  <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--ink)] p-4 text-xs leading-relaxed text-[var(--muted)]">
                    Select an element for Photoshop-like adjustments: brightness, contrast, saturation, invert, and desaturate.
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        Selected
                      </p>
                      <p className="mt-1 truncate text-sm font-semibold text-[var(--fg)]">
                        {selectedShape.name}
                      </p>
                    </div>

                    {(
                      [
                        ["brightness", "Jas", 0, 200],
                        ["contrast", "Kontrast", 0, 200],
                        ["saturate", "Saturation", 0, 200],
                      ] as const
                    ).map(([key, label, min, max]) => (
                      <div key={key}>
                        <div className="mb-1.5 flex items-center justify-between">
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                            {label}
                          </p>
                          <span className="font-mono text-[11px] text-[var(--fg)]">
                            {Math.round(selectedShape[key] ?? 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          value={selectedShape[key] ?? 100}
                          onChange={(e) =>
                            updateShape(selectedShape.id, {
                              [key]: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[var(--accent)]"
                        />
                      </div>
                    ))}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => invertShapeColors(selectedShape.id)}
                        className="rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
                      >
                        Invert (⌘I)
                      </button>
                      <button
                        type="button"
                        onClick={() => desaturateShape(selectedShape.id)}
                        className="rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
                      >
                        Desaturate
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateShape(
                            selectedShape.id,
                            { brightness: 100, contrast: 100, saturate: 100 },
                            true,
                          )
                        }
                        className="col-span-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition hover:border-[var(--accent)]/50"
                      >
                        Reset adjustments
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {sidebarTab === "effects" && (
              <div className="space-y-4">
                {!selectedShape || selectedShape.type === "frame" ? (
                  <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--ink)] p-4 text-xs leading-relaxed text-[var(--muted)]">
                    Select an element on the canvas and apply an effect. Works on shapes, text, and images.
                  </div>
                ) : (
                  <>
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                        Selected
                      </p>
                      <p className="mt-1 truncate text-sm font-semibold text-[var(--fg)]">
                        {selectedShape.name}
                      </p>
                    </div>
                    <div className="grid gap-2">
                      {EFFECT_PRESETS.map((effect) => (
                        <button
                          key={effect.id}
                          type="button"
                          onClick={() => updateShape(selectedShape.id, effect.patch, true)}
                          className="rounded-xl border border-[var(--line)] bg-[var(--ink)] px-3 py-2.5 text-left transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
                        >
                          <p className="text-xs font-semibold text-[var(--fg)]">{effect.name}</p>
                          <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                            {effect.description}
                          </p>
                        </button>
                      ))}
                    </div>
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                          Blur
                        </p>
                        <span className="font-mono text-[11px] text-[var(--fg)]">
                          {(selectedShape.blur ?? 0).toFixed(1)} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={12}
                        step={0.5}
                        value={selectedShape.blur ?? 0}
                        onChange={(e) =>
                          updateShape(selectedShape.id, { blur: Number(e.target.value) })
                        }
                        className="w-full accent-[var(--accent)]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateShape(
                            selectedShape.id,
                            { glow: !selectedShape.glow },
                            true,
                          )
                        }
                        className={[
                          "rounded-xl border px-3 py-2 text-xs font-medium transition",
                          selectedShape.glow
                            ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                            : "border-[var(--line)] bg-[var(--ink)] text-[var(--fg)] hover:border-[var(--accent)]/40",
                        ].join(" ")}
                      >
                        Glow
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateShape(
                            selectedShape.id,
                            { shadow: !selectedShape.shadow },
                            true,
                          )
                        }
                        className={[
                          "rounded-xl border px-3 py-2 text-xs font-medium transition",
                          selectedShape.shadow
                            ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                            : "border-[var(--line)] bg-[var(--ink)] text-[var(--fg)] hover:border-[var(--accent)]/40",
                        ].join(" ")}
                      >
                        Shadow
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {sidebarTab === "brand" && (
              <ColorHarmonies
                onPickColor={pickBrandColor}
                onApplyPalette={applyBrandPalette}
              />
            )}
            {sidebarTab === "tokens" && <TokensPanel />}
            {sidebarTab === "search" && <SearchReplacePanel />}
            {sidebarTab === "prototype" && <PrototypePanel />}
            {sidebarTab === "libraries" && <LibrariesPanel />}
            {sidebarTab === "a11y" && <A11yPanel />}
            {sidebarTab === "ai" && <AiAssistPanel />}
            {sidebarTab === "audit" && file?.id ? (
              <AuditPanel fileId={file.id} />
            ) : null}

            {sidebarTab === "uploads" && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUploadFiles(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleUploadFiles(e.dataTransfer.files)
                  }}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--ink)] px-4 py-7 text-center transition hover:border-[var(--accent)]/60 hover:bg-[var(--panel-2)]"
                >
                  <div className="grid size-10 place-items-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)]">
                    <Upload className="size-5" />
                  </div>
                  <p className="text-xs font-semibold text-[var(--fg)]">
                    Upload image
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">
                    PNG, JPG, SVG or drop here
                  </p>
                </button>

                {uploads.length > 0 ? (
                  <div>
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                      Uploaded ({uploads.length})
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {uploads.map((img) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() =>
                            addShape({
                              type: "image",
                              name: img.name.replace(/\.[^.]+$/, ""),
                              src: img.src,
                              w: img.w,
                              h: img.h,
                              fill: "transparent",
                              radius: 8,
                            })
                          }
                          className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--ink)] transition hover:border-[var(--accent)]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.src}
                            alt={img.name}
                            className="size-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--ink)]/60 p-3 text-[11px] leading-relaxed text-[var(--muted)]">
                    <div className="mb-1 flex items-center gap-1.5 font-medium text-[var(--fg)]">
                      <Sparkles className="size-3.5 text-[var(--accent-2)]" />
                      Local storage
                    </div>
                    Images are added directly to the canvas and stored locally in your browser.
                  </div>
                )}
              </div>
            )}

          </div>
        </aside>
      ) : null}

      <PanelResizeHandle
        edge="left"
        dragging={drawerResize.dragging}
        onPointerDown={onLeftResizePointerDown}
        onDoubleClick={() => {
          ensureDrawerOpen()
          drawerResize.reset()
        }}
        label="Expand left panel"
      />
    </div>
  )
}
