"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, FilePlus2, LogOut, Trash2 } from "lucide-react"
import { BRAND_ACCENT, BRAND_PREFIX, SITE_NAME } from "@/lib/site"
import { useAuthActions } from "@convex-dev/auth/react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { createDefaultBoardShapes } from "@/lib/default-board"
import {
  LocaleSwitcher,
  designFileName,
  displayUserName,
  formatFileCount,
  relativeUpdated,
  useI18n,
} from "@/i18n"

function FileThumb({
  previewFill,
  shapeCount,
  boardCount,
  emptyLabel,
}: {
  previewFill: string
  shapeCount: number
  boardCount: number
  emptyLabel: string
}) {
  const empty = shapeCount <= 1

  return (
    <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-[#08080c] ring-1 ring-[var(--line)]">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff0a 1px, transparent 1px), linear-gradient(to bottom, #ffffff0a 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      />
      <div
        className="absolute inset-[14%] rounded-md ring-1 ring-white/10"
        style={{
          background: `linear-gradient(145deg, ${previewFill} 0%, #0c0c12 72%)`,
        }}
      />
      <div className="absolute right-3 bottom-3 flex gap-1.5 font-mono text-[9px] text-white/55">
        <span>{boardCount} board{boardCount === 1 ? "" : "s"}</span>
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
  const me = useQuery(api.users.me)
  const createFile = useMutation(api.files.create)
  const removeFile = useMutation(api.files.remove)
  const { signOut } = useAuthActions()
  const router = useRouter()
  const userLabel = displayUserName(me?.name, me?.username)

  async function onCreate() {
    const name = designFileName((files?.length ?? 0) + 1, dict)
    const id = await createFile({
      name,
      shapes: createDefaultBoardShapes(),
    })
    router.push(`/file/${id}`)
  }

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
              <span className="dash-mark-tile" aria-hidden="true">
                L
              </span>
              <span className="dash-mark-copy">
                <span className="dash-mark-kicker">
                  {dict.dashboard.workspaceLabel}
                </span>
                <span className="dash-mark-name">
                  {BRAND_PREFIX}
                  <em>{BRAND_ACCENT}</em>
                </span>
              </span>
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

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-8">
        <div className="dash-reveal dash-reveal-2 mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[var(--fg)]">
              {dict.dashboard.yourFiles}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {dict.dashboard.yourFilesHint}
            </p>
          </div>
          {files ? (
            <span className="font-mono text-[11px] text-[var(--muted)]">
              {formatFileCount(files.length, locale, dict)}
            </span>
          ) : null}
        </div>

        {files === undefined ? (
          <div
            className="dash-reveal dash-reveal-3 preload-file-grid"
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
        ) : files.length === 0 ? (
          <button
            type="button"
            onClick={() => void onCreate()}
            className="dash-empty dash-reveal dash-reveal-3 flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-16 text-center"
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
          <ul className="dash-reveal dash-reveal-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {files.map((file) => (
              <li key={file.id} className="group relative">
                <Link
                  href={`/file/${file.id}`}
                  className="dash-file block rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3"
                >
                  <FileThumb
                    previewFill={file.previewFill ?? "#1a1a22"}
                    shapeCount={file.shapeCount ?? 0}
                    boardCount={file.boardCount ?? 0}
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
                <button
                  type="button"
                  title={dict.dashboard.deleteFile}
                  onClick={(e) => {
                    e.preventDefault()
                    void removeFile({ id: file.id as Id<"files"> })
                  }}
                  className="absolute top-3 right-3 rounded-lg bg-[var(--ink)]/85 p-1.5 text-[var(--muted)] opacity-0 backdrop-blur transition group-hover:opacity-100 hover:text-[var(--accent)] focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <footer className="dash-reveal dash-reveal-4 mt-auto border-t border-[var(--line)] pt-6 pb-2 text-xs leading-relaxed text-[var(--muted)]">
          <span className="font-semibold text-[var(--fg)]">{SITE_NAME}</span> —{" "}
          {dict.dashboard.footer}
        </footer>
      </main>
    </div>
  )
}

function EmptyMark() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      className="text-[var(--accent)]"
      aria-hidden
    >
      <rect
        x="6"
        y="8"
        width="36"
        height="28"
        rx="4"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.45"
      />
      <rect x="12" y="14" width="16" height="10" rx="2" fill="currentColor" />
      <circle cx="34" cy="20" r="5" fill="currentColor" fillOpacity="0.7" />
      <rect
        x="12"
        y="30"
        width="24"
        height="3"
        rx="1.5"
        fill="currentColor"
        fillOpacity="0.35"
      />
    </svg>
  )
}
