"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Download,
  FileCode2,
  FileJson,
  ImageDown,
  Keyboard,
  RefreshCw,
  Redo2,
  Save,
  Search,
  Undo2,
} from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useDesignStore } from "@/store/design-store"
import {
  copyFileSvg,
  exportFileJson,
  exportFilePng,
  exportFileSvg,
  printFileSvg,
} from "@/lib/export-board"
import { ShareDialog } from "./ShareDialog"
import { VersionsPanel } from "./VersionsPanel"
import { CommentsPanel } from "./CommentsPanel"
import { PresenceLayer } from "./PresenceLayer"
import { OfflineBanner } from "./OfflineBanner"
import { TeamsDialog } from "./TeamsDialog"
import { ConflictDialog } from "./ConflictDialog"
import { ShapeLocksLayer } from "./ShapeLocksLayer"
import { PresentOverlay } from "./PresentOverlay"
import { LayoutConstraintsBar } from "./LayoutConstraintsBar"
import { InspectOverlay } from "./InspectOverlay"
import { NotificationsBell } from "./NotificationsBell"
import {
  copyCssSnippet,
  copyTailwindSnippet,
  exportBatchFormats,
  exportNamedSlices,
  exportPdfPreset,
} from "@/lib/export-pipeline"
import { downloadExportPack } from "@/lib/export-pack"
import { importFigmaishJson, importSvgMarkup } from "@/lib/svg-import"
import { BRAND_ACCENT, BRAND_PREFIX } from "@/lib/site"
import type { DesignFile, Shape } from "@/lib/types"
import { BoardSwitcher } from "./BoardSwitcher"
import { BottomBar } from "./BottomBar"
import { Canvas } from "./Canvas"
import { CanvasMinimap } from "./CanvasMinimap"
import { CanvaSidebar } from "./CanvaSidebar"
import { ContextBar } from "./ContextBar"
import { EditorRightDock } from "./EditorRightDock"
import { EditorHotkeys } from "./EditorHotkeys"
import { EditorMenu } from "./EditorMenu"
import { ShortcutsPanel } from "./ShortcutsPanel"
import { EditorPreload } from "@/components/preload"

const AUTO_REFRESH_KEY = "lunacy_editor_autorefresh"

export function EditorShell({ fileId }: { fileId: string }) {
  const remoteFile = useQuery(
    api.files.get,
    fileId ? { id: fileId as Id<"files"> } : "skip",
  )
  const saveFile = useMutation(api.files.save)
  const renameRemote = useMutation(api.files.rename)
  const createFile = useMutation(api.files.create)
  const router = useRouter()

  const hydrateFile = useDesignStore((s) => s.hydrateFile)
  const setSidebarTab = useDesignStore((s) => s.setSidebarTab)
  const clearActiveFile = useDesignStore((s) => s.clearActiveFile)
  const file = useDesignStore((s) => s.activeFile())
  const board = useDesignStore((s) => s.activeBoard())
  const renameFile = useDesignStore((s) => s.renameFile)
  const revision = useDesignStore((s) => s.revision)
  const setZoom = useDesignStore((s) => s.setZoom)
  const setPan = useDesignStore((s) => s.setPan)
  const undo = useDesignStore((s) => s.undo)
  const redo = useDesignStore((s) => s.redo)
  const canUndo = useDesignStore((s) => s.past.length > 0)
  const canRedo = useDesignStore((s) => s.future.length > 0)
  const addShape = useDesignStore((s) => s.addShape)
  const showRulers = useDesignStore((s) => s.showRulers)
  const focusMode = useDesignStore((s) => s.focusMode)
  const previewMode = useDesignStore((s) => s.previewMode)
  const setFocusMode = useDesignStore((s) => s.setFocusMode)
  const setPreviewMode = useDesignStore((s) => s.setPreviewMode)
  const showGrid = useDesignStore((s) => s.showGrid)
  const toggleGrid = useDesignStore((s) => s.toggleGrid)

  const viewportRef = useRef<HTMLDivElement | null>(null)
  const exportMenuRef = useRef<HTMLDivElement | null>(null)
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const hydratedIdRef = useRef<string | null>(null)
  const lastRemoteUpdatedAtRef = useRef<number>(0)
  const lastSavedRevisionRef = useRef(0)
  const gridBeforePreview = useRef<boolean | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportBusy, setExportBusy] = useState<string | null>(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [whatsNewOpen, setWhatsNewOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [versionsOpen, setVersionsOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [teamsOpen, setTeamsOpen] = useState(false)
  const [conflict, setConflict] = useState<{
    shapes: Shape[]
    tokens?: unknown
    prototypeLinks?: unknown
    updatedAt: number
  } | null>(null)
  const createVersion = useMutation(api.versions.create)
  const mergeShapes = useMutation(api.locks.mergeShapes)
  const recordAudit = useMutation(api.audit.record)
  const me = useQuery(api.users.me)
  const lastVersionAtRef = useRef(0)
  const svgImportRef = useRef<HTMLInputElement | null>(null)
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error" | "dirty">(
    "saved",
  )
  const [autoRefresh, setAutoRefresh] = useState(true)
  const revisionRef = useRef(revision)
  const saveStateRef = useRef(saveState)
  const persistFileRef = useRef<(force?: boolean) => Promise<boolean>>(
    async () => false,
  )
  revisionRef.current = revision
  saveStateRef.current = saveState

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(AUTO_REFRESH_KEY)
      if (stored === "0") setAutoRefresh(false)
      if (stored === "1") setAutoRefresh(true)
    } catch {
      /* ignore */
    }
  }, [])

  // Flush offline write queue when back online — preserve baseUpdatedAt for conflicts.
  useEffect(() => {
    const flush = () => {
      void (async () => {
        const { listQueue, dequeueWrite, bumpAttempt } = await import(
          "@/lib/sync-queue"
        )
        const queue = await listQueue()
        for (const item of queue) {
          if (item.fileId !== fileId) continue
          try {
            const result = await saveFile({
              id: item.fileId as Id<"files">,
              shapes: item.payload.shapes,
              name: item.payload.name,
              tokens: item.payload.tokens ?? [],
              prototypeLinks: item.payload.prototypeLinks ?? [],
              pages: item.payload.pages,
              activePageId: item.payload.activePageId,
              activeBoardId: item.payload.activeBoardId,
              baseUpdatedAt: item.baseUpdatedAt,
            })
            if (result && "conflict" in result && result.conflict) {
              setConflict({
                shapes: result.shapes as Shape[],
                tokens: result.tokens,
                prototypeLinks: result.prototypeLinks,
                updatedAt: result.updatedAt,
              })
              await bumpAttempt(item.id)
              continue
            }
            if (result && "updatedAt" in result) {
              lastRemoteUpdatedAtRef.current = result.updatedAt
            }
            await dequeueWrite(item.id)
          } catch {
            await bumpAttempt(item.id).catch(() => {})
          }
        }
      })()
    }
    window.addEventListener("online", flush)
    flush()
    return () => window.removeEventListener("online", flush)
  }, [fileId, saveFile])

  function toggleAutoRefresh() {
    setAutoRefresh((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(AUTO_REFRESH_KEY, next ? "1" : "0")
      } catch {
        /* ignore */
      }
      return next
    })
  }

  const persistFile = useCallback(async (force = false) => {
    const current = useDesignStore.getState().activeFile()
    if (!current) return false
    setSaveState("saving")
    try {
      const baseUpdatedAt = force
        ? undefined
        : lastRemoteUpdatedAtRef.current || undefined
      const result = await saveFile({
        id: current.id as Id<"files">,
        shapes: current.shapes,
        name: current.name,
        tokens: current.tokens ?? [],
        prototypeLinks: current.prototypeLinks ?? [],
        pages: current.pages,
        activePageId: current.activePageId,
        activeBoardId: current.activeBoardId,
        baseUpdatedAt,
      })
      if (result && "conflict" in result && result.conflict) {
        setConflict({
          shapes: result.shapes as Shape[],
          tokens: result.tokens,
          prototypeLinks: result.prototypeLinks,
          updatedAt: result.updatedAt,
        })
        setSaveState("error")
        return false
      }
      lastSavedRevisionRef.current = useDesignStore.getState().revision
      lastRemoteUpdatedAtRef.current =
        result && "updatedAt" in result ? result.updatedAt : Date.now()
      setSaveState("saved")
      setConflict(null)
      void recordAudit({
        fileId: current.id as Id<"files">,
        action: "save",
        userName: me?.name || me?.username || "You",
      })
      const now = Date.now()
      if (now - lastVersionAtRef.current >= 120_000) {
        lastVersionAtRef.current = now
        void createVersion({
          fileId: current.id as Id<"files">,
          shapes: structuredClone(current.shapes),
        })
      }
      try {
        const { saveDraft } = await import("@/lib/offline-draft")
        await saveDraft(current)
        const { dequeueWrite } = await import("@/lib/sync-queue")
        await dequeueWrite(`q:${current.id}`)
      } catch {
        /* offline draft best-effort */
      }
      return true
    } catch {
      setSaveState("error")
      try {
        const { saveDraft } = await import("@/lib/offline-draft")
        await saveDraft(current)
        const { enqueueWrite } = await import("@/lib/sync-queue")
        await enqueueWrite(current, lastRemoteUpdatedAtRef.current || undefined)
      } catch {
        /* ignore */
      }
      return false
    }
  }, [saveFile, createVersion, recordAudit, me])

  persistFileRef.current = persistFile

  const fitBoard = useCallback(() => {
    const vp = viewportRef.current
    const activeBoard = useDesignStore.getState().activeBoard()
    if (!vp || !activeBoard) return
    const pad = 76
    const availW = Math.max(200, vp.clientWidth - pad * 2)
    const availH = Math.max(200, vp.clientHeight - pad * 2)
    const nextZoom = Math.min(
      1.15,
      Math.max(0.25, Math.min(availW / activeBoard.w, availH / activeBoard.h)),
    )
    const panX = Math.round(
      (vp.clientWidth - activeBoard.w * nextZoom) / 2 - activeBoard.x * nextZoom,
    )
    const panY = Math.round(
      (vp.clientHeight - activeBoard.h * nextZoom) / 2 - activeBoard.y * nextZoom,
    )
    setZoom(nextZoom)
    setPan(panX, panY)
  }, [setPan, setZoom])

  useEffect(() => {
    if (!remoteFile) return

    const isFirstHydrate = hydratedIdRef.current !== remoteFile.id
    const remoteNewer =
      remoteFile.updatedAt > lastRemoteUpdatedAtRef.current &&
      revisionRef.current === lastSavedRevisionRef.current &&
      saveStateRef.current === "saved"

    // Initial load, or pull remote changes when autorefresh is on and local is clean.
    if (!isFirstHydrate && !(autoRefresh && remoteNewer)) return

    let cancelled = false
    void (async () => {
      let shapes = (remoteFile.shapes as Shape[]) ?? []
      let updatedAt = remoteFile.updatedAt
      let activeBoardId =
        (remoteFile as { activeBoardId?: string }).activeBoardId ?? undefined
      let restoredFromDraft = false
      if (isFirstHydrate) {
        try {
          const { loadDraft } = await import("@/lib/offline-draft")
          const draft = await loadDraft(remoteFile.id)
          // Prefer newer offline work silently — never block with native confirm.
          if (draft && draft.savedAt > remoteFile.updatedAt) {
            shapes = draft.shapes
            updatedAt = draft.savedAt
            activeBoardId = draft.activeBoardId
            restoredFromDraft = true
          }
        } catch {
          /* ignore draft restore */
        }
      }
      if (cancelled) return
      hydrateFile({
        id: remoteFile.id,
        name: remoteFile.name,
        updatedAt,
        shapes,
        tokens: (remoteFile as { tokens?: DesignFile["tokens"] }).tokens ?? [],
        prototypeLinks:
          (remoteFile as { prototypeLinks?: DesignFile["prototypeLinks"] })
            .prototypeLinks ?? [],
        pages: (remoteFile as { pages?: DesignFile["pages"] }).pages,
        activePageId: (remoteFile as { activePageId?: string }).activePageId,
        activeBoardId,
      })
      hydratedIdRef.current = remoteFile.id
      lastRemoteUpdatedAtRef.current = remoteFile.updatedAt
      lastSavedRevisionRef.current = useDesignStore.getState().revision
      setSaveState(restoredFromDraft ? "dirty" : "saved")
      if (isFirstHydrate) {
        requestAnimationFrame(() => fitBoard())
      }
      if (restoredFromDraft) {
        // Push recovered offline work back to the server without prompting.
        void persistFileRef.current(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [remoteFile, hydrateFile, fitBoard, autoRefresh])

  useEffect(() => {
    return () => {
      clearActiveFile()
      hydratedIdRef.current = null
    }
  }, [clearActiveFile])

  useEffect(() => {
    if (!file || revision === 0) return
    if (hydratedIdRef.current !== file.id) return
    if (revision === lastSavedRevisionRef.current) return

    // Always keep a local draft as revision changes (offline safety).
    const draftTimer = window.setTimeout(() => {
      const current = useDesignStore.getState().activeFile()
      if (!current) return
      void import("@/lib/offline-draft")
        .then(({ saveDraft }) => saveDraft(current))
        .catch(() => {})
    }, 600)

    if (!autoRefresh) {
      setSaveState("dirty")
      return () => window.clearTimeout(draftTimer)
    }

    setSaveState("saving")
    const timer = window.setTimeout(() => {
      void persistFile()
    }, 450)

    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(draftTimer)
    }
  }, [revision, file?.id, autoRefresh, persistFile])

  // Periodic safety sync while autorefresh is on.
  useEffect(() => {
    if (!autoRefresh || !file) return
    const timer = window.setInterval(() => {
      const state = useDesignStore.getState()
      if (state.revision === lastSavedRevisionRef.current) return
      if (hydratedIdRef.current !== file.id) return
      void persistFile()
    }, 15_000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, file?.id, persistFile])

  // Turning autorefresh back on flushes any pending local edits.
  useEffect(() => {
    if (!autoRefresh || !file) return
    if (revision === 0) return
    if (revision === lastSavedRevisionRef.current) return
    void persistFile()
  }, [autoRefresh]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false)
      }
    }
    window.addEventListener("mousedown", close)
    return () => window.removeEventListener("mousedown", close)
  }, [])

  async function runExport(
    kind:
      | "png"
      | "svg"
      | "json"
      | "copy-svg"
      | "print"
      | "pdf"
      | "batch"
      | "slices"
      | "css"
      | "tailwind",
  ) {
    if (!file) return
    setExportBusy(kind)
    try {
      if (kind === "png") await exportFilePng(file)
      if (kind === "svg") exportFileSvg(file)
      if (kind === "json") exportFileJson(file)
      if (kind === "copy-svg") await copyFileSvg(file)
      if (kind === "print") printFileSvg(file)
      if (kind === "pdf") exportPdfPreset(file)
      if (kind === "batch") await exportBatchFormats(file)
      if (kind === "slices") await exportNamedSlices(file)
      if (kind === "css") {
        const ids = useDesignStore.getState().mutableSelectedIds()
        await copyCssSnippet(file, ids.length ? ids : file.shapes.map((s) => s.id))
      }
      if (kind === "tailwind") {
        const ids = useDesignStore.getState().mutableSelectedIds()
        await copyTailwindSnippet(
          file,
          ids.length ? ids : file.shapes.map((s) => s.id),
        )
      }
    } finally {
      setExportBusy(null)
      setExportOpen(false)
    }
  }

  async function snapshotVersion(label?: string) {
    if (!file) return
    const now = Date.now()
    if (!label && now - lastVersionAtRef.current < 120_000) return
    lastVersionAtRef.current = now
    await createVersion({
      fileId: file.id as Id<"files">,
      shapes: structuredClone(file.shapes),
      label,
    })
  }

  async function duplicateCurrentFile() {
    if (!file) return
    const id = await createFile({
      name: `${file.name} kópia`,
      shapes: structuredClone(file.shapes),
    })
    router.push(`/file/${id}`)
  }

  function renameCurrentFile() {
    if (!file) return
    const next = window.prompt("Nový názov súboru", file.name)
    if (!next?.trim()) return
    renameFile(file.id, next.trim())
    void renameRemote({ id: file.id as Id<"files">, name: next.trim() })
  }

  function importImageFile(fileList: FileList | null) {
    const picked = fileList?.[0]
    if (!picked) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = String(reader.result ?? "")
      if (!src) return
      const isSvg =
        picked.type === "image/svg+xml" || picked.name.toLowerCase().endsWith(".svg")
      addShape({
        type: "image",
        name: picked.name.replace(/\.[^.]+$/, "") || (isSvg ? "SVG" : "Obrázok"),
        src,
        w: isSvg ? 160 : 280,
        h: isSvg ? 160 : 200,
        fill: "transparent",
        radius: 0,
      })
    }
    reader.readAsDataURL(picked)
  }

  useEffect(() => {
    if (previewMode) {
      if (gridBeforePreview.current === null) {
        gridBeforePreview.current = showGrid
      }
      if (showGrid) toggleGrid()
    } else if (gridBeforePreview.current !== null) {
      if (gridBeforePreview.current !== showGrid) toggleGrid()
      gridBeforePreview.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (focusMode || previewMode)) {
        setFocusMode(false)
        setPreviewMode(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [focusMode, previewMode, setFocusMode, setPreviewMode])

  if (remoteFile === undefined) {
    return <EditorPreload label="Načítavam súbor…" />
  }

  if (remoteFile === null || !file) {
    return (
      <div className="app-shell flex h-full items-center justify-center bg-[var(--ink)] text-sm text-[var(--muted)]">
        Súbor sa nenašiel.{" "}
        <Link href="/workspace" className="ml-2 font-medium text-[var(--accent)] hover:underline">
          Späť na súbory
        </Link>
      </div>
    )
  }

  const hideChrome = focusMode || previewMode

  return (
    <div
      className={[
        "app-shell relative flex h-full flex-col bg-[var(--ink)]",
        previewMode ? "editor-preview-mode" : "",
        focusMode ? "editor-focus-mode" : "",
      ].join(" ")}
    >
      <input
        ref={importInputRef}
        type="file"
        accept="image/*,.svg,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          importImageFile(e.target.files)
          e.target.value = ""
        }}
      />
      <input
        ref={svgImportRef}
        type="file"
        accept=".svg,image/svg+xml,.json,application/json"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0]
          if (!picked) return
          const reader = new FileReader()
          reader.onload = () => {
            const text = String(reader.result ?? "")
            const shapes = picked.name.endsWith(".json")
              ? importFigmaishJson(text)
              : importSvgMarkup(text)
            useDesignStore.getState().importShapes(shapes)
            if (file) {
              void recordAudit({
                fileId: file.id as Id<"files">,
                action: "import",
                userName: me?.name || me?.username || "You",
                meta: { file: picked.name, count: shapes.length },
              })
            }
          }
          reader.readAsText(picked)
          e.target.value = ""
        }}
      />
      <EditorHotkeys
        onFitBoard={fitBoard}
        onToggleShortcuts={() => setShortcutsOpen((v) => !v)}
        onExportJson={() => void runExport("json")}
      />
      <OfflineBanner />
      <ShortcutsPanel open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ShareDialog
        fileId={file.id}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
      <VersionsPanel
        fileId={file.id}
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        onSaveNamed={() => void snapshotVersion(`Manual ${new Date().toLocaleString()}`)}
      />
      <CommentsPanel
        fileId={file.id}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
      />
      <TeamsDialog
        fileId={file.id}
        open={teamsOpen}
        onClose={() => setTeamsOpen(false)}
      />
      <ConflictDialog
        open={Boolean(conflict)}
        remoteShapes={conflict?.shapes ?? []}
        onKeepLocal={() => {
          setConflict(null)
          void persistFile(true)
        }}
        onTakeRemote={() => {
          if (!conflict || !file) return
          hydrateFile({
            id: file.id,
            name: file.name,
            updatedAt: conflict.updatedAt,
            shapes: conflict.shapes,
            tokens: (conflict.tokens as DesignFile["tokens"]) ?? [],
            prototypeLinks:
              (conflict.prototypeLinks as DesignFile["prototypeLinks"]) ?? [],
            activeBoardId:
              (conflict as { activeBoardId?: string }).activeBoardId ??
              file.activeBoardId,
          })
          lastRemoteUpdatedAtRef.current = conflict.updatedAt
          lastSavedRevisionRef.current = useDesignStore.getState().revision
          setConflict(null)
          setSaveState("saved")
        }}
        onMerge={() => {
          if (!file) return
          // Server resolves locks from shapeLocks; selection is only a hint.
          const locked = useDesignStore.getState().mutableSelectedIds()
          void mergeShapes({
            fileId: file.id as Id<"files">,
            localShapes: file.shapes,
            lockedShapeIds: locked,
          }).then((res) => {
            hydrateFile({
              ...file,
              shapes: res.shapes as Shape[],
              updatedAt: res.updatedAt,
            })
            lastRemoteUpdatedAtRef.current = res.updatedAt
            setConflict(null)
            setSaveState("saved")
          })
        }}
      />

      {whatsNewOpen ? (
        <div className="editor-whatsnew">
          <div className="editor-whatsnew-card">
            <h3>Čo je nové</h3>
            <ul>
              <li>Viaceré boards v jednom projekte — prepínač v top bare</li>
              <li>Rozšírené menu: Súbor, Úpravy, Zobrazenie, Usporiadať, Vložiť</li>
              <li>Kopírovať / vložiť tvary, skupiny, zamknutie, otočenie 90°</li>
              <li>Focus režim, náhľad, pravítka, zmena veľkosti dosky</li>
            </ul>
            <button type="button" onClick={() => setWhatsNewOpen(false)}>
              Rozumiem
            </button>
          </div>
        </div>
      ) : null}

      {!hideChrome ? (
      <header className="editor-top editor-chrome-in">
        <div className="editor-top-left">
          <Link href="/workspace" className="editor-brand" title="Späť na súbory">
            <span className="editor-brand-tile" aria-hidden="true">
              L
            </span>
            <span className="editor-brand-name">
              {BRAND_PREFIX}
              <em>{BRAND_ACCENT}</em>
            </span>
          </Link>

          <div className="editor-top-cluster">
            <EditorMenu
              onExport={(kind) => void runExport(kind)}
              onCopySvg={() => void runExport("copy-svg")}
              onPrint={() => void runExport("print")}
              onShare={() => setShareOpen(true)}
              onVersions={() => setVersionsOpen(true)}
              onComments={() => setCommentsOpen(true)}
              onTeams={() => setTeamsOpen(true)}
              onExportExtra={(kind) => void runExport(kind)}
              onPresent={() => useDesignStore.getState().setPresentMode(true)}
              onExportPack={() => file && void downloadExportPack(file)}
              onImportSvg={() => svgImportRef.current?.click()}
              onFitBoard={fitBoard}
              onOpenShortcuts={() => setShortcutsOpen(true)}
              onDuplicateFile={() => void duplicateCurrentFile()}
              onRenameFile={renameCurrentFile}
              onImportImage={() => importInputRef.current?.click()}
              onWhatsNew={() => setWhatsNewOpen(true)}
              exportBusy={exportBusy}
            />
          </div>

          <div className="editor-history">
            <button
              type="button"
              title="Späť (⌘Z)"
              disabled={!canUndo}
              onClick={undo}
              className="editor-icon-btn"
            >
              <Undo2 className="size-3.5" />
            </button>
            <button
              type="button"
              title="Znova (⌘⇧Z)"
              disabled={!canRedo}
              onClick={redo}
              className="editor-icon-btn"
            >
              <Redo2 className="size-3.5" />
            </button>
          </div>

          <div className="editor-title-wrap">
            <input
              aria-label="Názov dizajnu"
              value={file.name}
              onChange={(e) => {
                const name = e.target.value
                renameFile(file.id, name)
                void renameRemote({ id: file.id as Id<"files">, name })
              }}
              className="editor-title-input"
            />
          </div>

          <BoardSwitcher onFocusBoard={fitBoard} />

          <div className="editor-sync">
            <button
              type="button"
              onClick={toggleAutoRefresh}
              title={
                autoRefresh
                  ? "Autorefresh zapnutý — automatické ukladanie a sync"
                  : "Autorefresh vypnutý — ukladaj manuálne"
              }
              aria-pressed={autoRefresh}
              className={[
                "editor-sync-auto",
                autoRefresh ? "is-on" : "",
              ].join(" ")}
            >
              <RefreshCw
                className={[
                  "size-3",
                  autoRefresh && saveState === "saving" ? "animate-spin" : "",
                ].join(" ")}
              />
              Auto
            </button>
            <span
              className={[
                "editor-sync-status",
                saveState === "error"
                  ? "is-error"
                  : saveState === "dirty"
                    ? "is-dirty"
                    : saveState === "saving"
                      ? "is-saving"
                      : "is-saved",
              ].join(" ")}
            >
              {saveState === "saving" ? (
                <>
                  <Cloud className="size-3" />
                  Ukladám
                </>
              ) : saveState === "error" ? (
                <>
                  <CloudOff className="size-3" />
                  Chyba
                </>
              ) : saveState === "dirty" ? (
                <>
                  <CloudOff className="size-3" />
                  Neuložené
                </>
              ) : (
                <>
                  <Check className="size-3" />
                  Uložené
                </>
              )}
            </span>
            {!autoRefresh && saveState !== "saved" ? (
              <button
                type="button"
                onClick={() => void persistFile()}
                disabled={saveState === "saving"}
                className="editor-sync-save"
              >
                <Save className="size-3" />
                Uložiť
              </button>
            ) : null}
          </div>
        </div>

        <div className="editor-top-right">
          {board ? (
            <span className="editor-dims">
              {Math.round(board.w)}
              <i>×</i>
              {Math.round(board.h)}
            </span>
          ) : null}

          <NotificationsBell />

          <button
            type="button"
            title="Hľadať (⌘F)"
            onClick={() => {
              setSidebarTab("search")
              requestAnimationFrame(() => {
                document
                  .querySelector<HTMLInputElement>("[data-editor-search-input]")
                  ?.focus()
              })
            }}
            className="editor-icon-btn"
          >
            <Search className="size-3.5" />
          </button>

          <button
            type="button"
            title="Klávesové skratky (⌘/)"
            onClick={() => setShortcutsOpen(true)}
            className="editor-icon-btn"
          >
            <Keyboard className="size-3.5" />
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="editor-export-btn"
              aria-expanded={exportOpen}
            >
              <Download className="size-3.5" />
              <span>Exportovať</span>
              <ChevronDown className="size-3.5 opacity-80" />
            </button>

            {exportOpen ? (
              <div className="editor-popover editor-popover-end">
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => runExport("png")}
                  className="editor-popover-item"
                >
                  <ImageDown className="size-4 text-[var(--accent)]" />
                  <span>
                    <strong>
                      {exportBusy === "png" ? "Generujem PNG…" : "Stiahnuť PNG"}
                    </strong>
                    <small>Vysoké rozlíšenie 2×</small>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => runExport("svg")}
                  className="editor-popover-item"
                >
                  <FileCode2 className="size-4 text-[var(--accent-2)]" />
                  <span>
                    <strong>Stiahnuť SVG</strong>
                    <small>Čistý vektorový formát</small>
                  </span>
                </button>
                <div className="editor-popover-sep" />
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => runExport("json")}
                  className="editor-popover-item"
                >
                  <FileJson className="size-4 text-[var(--muted)]" />
                  <span>
                    <strong>Export JSON</strong>
                    <small>Záloha projektu</small>
                  </span>
                </button>
                <div className="editor-popover-sep" />
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => runExport("copy-svg")}
                  className="editor-popover-item"
                >
                  <FileCode2 className="size-4 text-[var(--accent-2)]" />
                  <span>
                    <strong>Kopírovať SVG</strong>
                    <small>Do schránky</small>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={exportBusy !== null}
                  onClick={() => runExport("print")}
                  className="editor-popover-item"
                >
                  <Download className="size-4 text-[var(--muted)]" />
                  <span>
                    <strong>Tlač / PDF</strong>
                    <small>Systémový print dialog</small>
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      ) : (
        <button
          type="button"
          className="editor-exit-focus"
          onClick={() => {
            setFocusMode(false)
            setPreviewMode(false)
          }}
        >
          Esc · Ukončiť {previewMode ? "náhľad" : "focus"}
        </button>
      )}

      <div className="editor-chrome-in-delay relative flex min-h-0 flex-1">
        {!hideChrome ? <CanvaSidebar onFitBoard={fitBoard} /> : null}

        <div className="flex min-w-0 flex-1 flex-col">
          {!hideChrome ? <ContextBar /> : null}
          {!hideChrome ? <LayoutConstraintsBar /> : null}
          <div className="relative min-h-0 flex-1">
            {showRulers && board ? (
              <>
                <div className="editor-ruler editor-ruler-x" aria-hidden="true">
                  {Array.from({ length: Math.ceil(board.w / 50) + 1 }).map((_, i) => (
                    <span key={i} style={{ left: i * 50 }}>
                      {i * 50}
                    </span>
                  ))}
                </div>
                <div className="editor-ruler editor-ruler-y" aria-hidden="true">
                  {Array.from({ length: Math.ceil(board.h / 50) + 1 }).map((_, i) => (
                    <span key={i} style={{ top: i * 50 }}>
                      {i * 50}
                    </span>
                  ))}
                </div>
              </>
            ) : null}
            <Canvas viewportRef={viewportRef} />
            {!hideChrome ? <CanvasMinimap /> : null}
            <PresenceLayer fileId={file.id} viewportRef={viewportRef} />
            <ShapeLocksLayer fileId={file.id} />
            <PresentOverlay />
            <InspectOverlay />
          </div>
          {!hideChrome ? <BottomBar onFitBoard={fitBoard} /> : null}
        </div>

        {!hideChrome ? <EditorRightDock /> : null}
      </div>
    </div>
  )
}
