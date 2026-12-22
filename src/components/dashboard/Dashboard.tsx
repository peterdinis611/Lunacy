"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import {
  ArrowLeft,
  FilePlus2,
  FolderPlus,
  LogOut,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from "lucide-react"
import { BrandLockup } from "@/components/brand/BrandMark"
import { SITE_NAME } from "@/lib/site"
import { useAuthActions } from "@convex-dev/auth/react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { createDefaultBoardShapes } from "@/lib/default-board"
import { SafeSvg } from "@/components/SafeSvg"
import {
  LocaleSwitcher,
  designFileName,
  displayUserName,
  formatFileCount,
  relativeUpdated,
  useI18n,
} from "@/i18n"

type ViewId = "recent" | "starred" | "trash"

function FileThumb({
  previewSvg,
  previewFill,
  shapeCount,
  boardCount,
  empty,
  emptyLabel,
}: {
  previewSvg?: string
  previewFill: string
  shapeCount: number
  boardCount: number
  empty: boolean
  emptyLabel: string
}) {
  return (
    <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-[#08080c] ring-1 ring-[var(--line)]">
      {previewSvg ? (
        <SafeSvg
          svg={previewSvg}
          alt=""
          className="dash-thumb-svg absolute inset-0 h-full w-full object-contain"
        />
      ) : (
        <div
          className="absolute inset-[14%] rounded-md ring-1 ring-white/10"
          style={{
            background: `linear-gradient(145deg, ${previewFill} 0%, #0c0c12 72%)`,
          }}
        />
      )}
      <div className="absolute right-3 bottom-3 flex gap-1.5 font-mono text-[9px] text-white/70">
        <span>
          {boardCount} board{boardCount === 1 ? "" : "s"}
        </span>
        <span>·</span>
        <span>{shapeCount} layers</span>
      </div>
      {empty ? (
        <div className="absolute inset-0 grid place-items-center text-[10px] text-[var(--muted)]">
          {emptyLabel}
        </div>
      ) : null}
    </div>
  )
}

export function Dashboard() {
  const { dict, locale } = useI18n()
  const files = useQuery(api.files.list)
  const trash = useQuery(api.files.listTrash)
  const folders = useQuery(api.folders.list)
  const me = useQuery(api.users.me)
  const createFile = useMutation(api.files.create)
  const removeFile = useMutation(api.files.remove)
  const restoreFile = useMutation(api.files.restore)
  const purgeFile = useMutation(api.files.purge)
  const toggleStar = useMutation(api.files.toggleStar)
  const moveToFolder = useMutation(api.files.moveToFolder)
  const createFolder = useMutation(api.folders.create)
  const renameFolder = useMutation(api.folders.rename)
  const removeFolder = useMutation(api.folders.remove)
  const { signOut } = useAuthActions()
  const router = useRouter()
  const userLabel = displayUserName(me?.name, me?.username)

  const [view, setView] = useState<ViewId>("recent")
  const [query, setQuery] = useState("")
  const [folderId, setFolderId] = useState<string | null>(null)
  const [folderDraft, setFolderDraft] = useState("")
  const [creatingFolder, setCreatingFolder] = useState(false)

  async function onCreate() {
    const name = designFileName((files?.length ?? 0) + 1, dict)
    const id = await createFile({
      name,
      shapes: createDefaultBoardShapes(),
    })
    if (folderId) {
      await moveToFolder({ id, folderId: folderId as Id<"folders"> })
    }
    router.push(`/file/${id}`)
  }

  const source = view === "trash" ? trash : files
  const visible = useMemo(() => {
    const rows = source ?? []
    const needle = query.trim().toLowerCase()
    return rows.filter((file) => {
      if (view === "starred" && !file.starred) return false
      if (view !== "trash" && folderId && file.folderId !== folderId) return false
      if (needle && !file.name.toLowerCase().includes(needle)) return false
      return true
    })
  }, [source, view, folderId, query])

  const emptyCopy =
    query.trim()
      ? dict.dashboard.emptySearch
      : view === "starred"
        ? dict.dashboard.emptyStarred
        : view === "trash"
          ? dict.dashboard.emptyTrash
          : folderId
            ? dict.dashboard.emptyFolder
            : dict.dashboard.emptyTitle

  const initials = userLabel
    ? userLabel
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
    : ""

  return (
    <div className="dash app-shell flex h-full flex-col overflow-auto">
      <header className="dash-top">
        <div className="dash-top-inner dash-reveal dash-reveal-1">
          <div className="dash-top-brand">
            <Link
              href="/"
              className="dash-home"
              title={dict.dashboard.home}
              aria-label={dict.dashboard.home}
            >
              <ArrowLeft className="size-3.5" />
            </Link>
            <Link href="/workspace" className="dash-mark">
              <BrandLockup
                size="md"
                kicker={dict.dashboard.workspaceLabel}
              />
            </Link>
          </div>

          <div className="dash-top-tools">
            <LocaleSwitcher className="dash-locale" />
            {me ? (
              <div className="dash-account">
                <span className="dash-avatar" aria-hidden="true">
                  {initials || "U"}
                </span>
                <span className="dash-account-meta">
                  <span className="dash-account-label">
                    {dict.dashboard.workspaceLabel}
                  </span>
                  <span className="dash-account-name">{userLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut()
                    router.push("/login")
                    router.refresh()
                  }}
                  title={dict.dashboard.signOutTitle}
                  aria-label={dict.dashboard.signOutTitle}
                  className="dash-signout"
                >
                  <LogOut className="size-3.5" />
                  <span>{dict.dashboard.signOut}</span>
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => void onCreate()}
              className="dash-cta"
            >
              <FilePlus2 className="size-4" />
              <span>{dict.dashboard.newFile}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dash-library mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8">
        <div className="dash-reveal dash-reveal-2 mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[var(--fg)]">
              {dict.dashboard.yourFiles}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {dict.dashboard.yourFilesHint}
            </p>
          </div>
          {source ? (
            <span className="font-mono text-[11px] text-[var(--muted)]">
              {formatFileCount(visible.length, locale, dict)}
            </span>
          ) : null}
        </div>

        <div className="dash-reveal dash-reveal-2 dash-toolbar mb-6">
          <label className="dash-search">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.dashboard.searchPlaceholder}
              aria-label={dict.dashboard.searchPlaceholder}
            />
          </label>
          <div className="dash-views" role="tablist" aria-label={dict.dashboard.yourFiles}>
            {(
              [
                ["recent", dict.dashboard.recent],
                ["starred", dict.dashboard.starred],
                ["trash", dict.dashboard.trash],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                className={view === id ? "is-on" : ""}
                onClick={() => {
                  setView(id)
                  if (id === "trash") setFolderId(null)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="dash-reveal dash-reveal-3 dash-library-grid">
          <aside className="dash-folders">
            <p className="dash-folders-kicker">{dict.dashboard.folders}</p>
            <button
              type="button"
              className={!folderId ? "is-on" : ""}
              onClick={() => setFolderId(null)}
            >
              {dict.dashboard.allFiles}
            </button>
            {(folders ?? []).map((folder) => (
              <div key={folder.id} className="dash-folder-row">
                <button
                  type="button"
                  className={folderId === folder.id ? "is-on" : ""}
                  onClick={() => {
                    setFolderId(folder.id)
                    setView("recent")
                  }}
                >
                  {folder.name}
                </button>
                <button
                  type="button"
                  title={dict.dashboard.renameFolder}
                  onClick={() => {
                    const next = window.prompt(
                      dict.dashboard.folderName,
                      folder.name,
                    )
                    if (next?.trim()) {
                      void renameFolder({ id: folder.id, name: next.trim() })
                    }
                  }}
                >
                  ···
                </button>
                <button
                  type="button"
                  title={dict.dashboard.deleteFolder}
                  onClick={() => {
                    void removeFolder({ id: folder.id })
                    if (folderId === folder.id) setFolderId(null)
                  }}
                >
                  ×
                </button>
              </div>
            ))}
            {creatingFolder ? (
              <form
                className="dash-folder-create"
                onSubmit={(e) => {
                  e.preventDefault()
                  const name = folderDraft.trim()
                  if (!name) return
                  void createFolder({ name }).then(() => {
                    setFolderDraft("")
                    setCreatingFolder(false)
                  })
                }}
              >
                <input
                  autoFocus
                  value={folderDraft}
                  onChange={(e) => setFolderDraft(e.target.value)}
                  placeholder={dict.dashboard.folderName}
                  aria-label={dict.dashboard.folderName}
                />
              </form>
            ) : (
              <button
                type="button"
                className="dash-folder-new"
                onClick={() => setCreatingFolder(true)}
              >
                <FolderPlus className="size-3.5" />
                {dict.dashboard.newFolder}
              </button>
            )}
          </aside>

          <div className="min-w-0 flex-1">
            {source === undefined ? (
              <div
                className="preload-file-grid"
                role="status"
                aria-live="polite"
                aria-busy="true"
                aria-label={dict.dashboard.loading}
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <article
                    key={i}
                    className="preload-file-card"
                    style={{ animationDelay: `${80 + i * 60}ms` }}
                  >
                    <div className="preload-file-thumb">
                      <span className="preload-scan is-soft" />
                      <span className="preload-shape is-a" />
                      <span className="preload-shape is-c" />
                    </div>
                    <span className="preload-bar is-md" />
                    <span className="preload-bar is-sm" />
                  </article>
                ))}
              </div>
            ) : visible.length === 0 ? (
              view === "recent" && !query && !folderId && (files?.length ?? 0) === 0 ? (
                <button
                  type="button"
                  onClick={() => void onCreate()}
                  className="dash-empty flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-16 text-center"
                >
                  <EmptyMark />
                  <div>
                    <p className="text-sm font-semibold text-[var(--fg)]">
                      {dict.dashboard.emptyTitle}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {dict.dashboard.emptyHint}
                    </p>
                  </div>
                </button>
              ) : (
                <div className="dash-empty rounded-2xl px-6 py-16 text-center">
                  <p className="text-sm font-semibold text-[var(--fg)]">{emptyCopy}</p>
                </div>
              )
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((file) => (
                  <li key={file.id} className="group relative">
                    {view === "trash" ? (
                      <div className="dash-file block rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3">
                        <FileThumb
                          previewSvg={file.previewSvg}
                          previewFill={file.previewFill ?? "#1a1a22"}
                          shapeCount={file.shapeCount ?? 0}
                          boardCount={file.boardCount ?? 0}
                          empty={Boolean(file.previewEmpty)}
                          emptyLabel={dict.dashboard.emptyCanvas}
                        />
                        <div className="px-1 pb-1">
                          <p className="truncate text-sm font-semibold text-[var(--fg)]">
                            {file.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                            {relativeUpdated(file.deletedAt ?? file.updatedAt, locale, dict)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <Link
                        href={`/file/${file.id}`}
                        className="dash-file block rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3"
                      >
                        <FileThumb
                          previewSvg={file.previewSvg}
                          previewFill={file.previewFill ?? "#1a1a22"}
                          shapeCount={file.shapeCount ?? 0}
                          boardCount={file.boardCount ?? 0}
                          empty={Boolean(file.previewEmpty)}
                          emptyLabel={dict.dashboard.emptyCanvas}
                        />
                        <div className="flex items-start justify-between gap-2 px-1 pb-1">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--fg)]">
                              {file.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                              {relativeUpdated(file.updatedAt, locale, dict)}
                            </p>
                          </div>
                        </div>
                      </Link>
                    )}

                    <div
                      className={`absolute top-3 right-3 flex gap-1 transition ${
                        file.starred && view !== "trash"
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                      }`}
                    >
                      {view !== "trash" ? (
                        <>
                          <button
                            type="button"
                            title={
                              file.starred
                                ? dict.dashboard.unstarFile
                                : dict.dashboard.starFile
                            }
                            onClick={(e) => {
                              e.preventDefault()
                              void toggleStar({ id: file.id as Id<"files"> })
                            }}
                            className={`rounded-lg bg-[var(--ink)]/85 p-1.5 backdrop-blur hover:text-[var(--accent)] ${
                              file.starred
                                ? "text-[var(--accent)]"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            <Star
                              className="size-3.5"
                              fill={file.starred ? "currentColor" : "none"}
                            />
                          </button>
                          {file.isOwner ? (
                            <button
                              type="button"
                              title={dict.dashboard.deleteFile}
                              onClick={(e) => {
                                e.preventDefault()
                                void removeFile({ id: file.id as Id<"files"> })
                              }}
                              className="rounded-lg bg-[var(--ink)]/85 p-1.5 text-[var(--muted)] backdrop-blur hover:text-[var(--accent)]"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          ) : null}
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            title={dict.dashboard.restoreFile}
                            onClick={() =>
                              void restoreFile({ id: file.id as Id<"files"> })
                            }
                            className="rounded-lg bg-[var(--ink)]/85 p-1.5 text-[var(--muted)] backdrop-blur hover:text-[var(--accent-2)]"
                          >
                            <RotateCcw className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title={dict.dashboard.deleteForever}
                            onClick={() =>
                              void purgeFile({ id: file.id as Id<"files"> })
                            }
                            className="rounded-lg bg-[var(--ink)]/85 p-1.5 text-[var(--muted)] backdrop-blur hover:text-[var(--accent)]"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {view !== "trash" && file.isOwner ? (
                      <label className="mt-2 block px-1">
                        <span className="sr-only">{dict.dashboard.moveToFolder}</span>
                        <select
                          value={file.folderId ?? ""}
                          onChange={(e) => {
                            const next = e.target.value
                            void moveToFolder({
                              id: file.id as Id<"files">,
                              folderId: next
                                ? (next as Id<"folders">)
                                : null,
                            })
                          }}
                          className="dash-move"
                        >
                          <option value="">{dict.dashboard.noFolder}</option>
                          {(folders ?? []).map((folder) => (
                            <option key={folder.id} value={folder.id}>
                              {folder.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <footer className="dash-reveal dash-reveal-4 mt-auto border-t border-[var(--line)] pt-6 pb-2 text-xs leading-relaxed text-[var(--muted)]">
          <span className="font-semibold text-[var(--fg)]">{SITE_NAME}</span> —{" "}
          {dict.dashboard.footer}
        </footer>
      </main>
    </div>
  )
}

function EmptyMark() {
  return <BrandLockup size="lg" showWordmark={false} className="opacity-90" />
}
