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
import type { Shape } from "@/lib/types"
import {
  LocaleSwitcher,
  designFileName,
  displayUserName,
  formatFileCount,
  relativeUpdated,
  useI18n,
} from "@/i18n"

function FileThumb({
  shapes,
  emptyLabel,
}: {
  shapes: Shape[]
  emptyLabel: string
}) {
  const visible = shapes.filter((s) => s.visible !== false).slice(0, 12)
  const frame = visible.find((s) => s.type === "frame")
  const content = visible.filter((s) => s.type !== "frame")
  const viewW = frame?.w ?? 720
  const viewH = frame?.h ?? 480
  const ox = frame?.x ?? 0
  const oy = frame?.y ?? 0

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
      <svg
        className="absolute inset-[10%] size-[80%]"
        viewBox={`${ox} ${oy} ${viewW} ${viewH}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        {frame ? (
          <rect
            x={frame.x}
            y={frame.y}
            width={frame.w}
            height={frame.h}
            fill={frame.fill || "#1a1a22"}
            stroke="#4a4a58"
            strokeWidth={3}
          />
        ) : null}
        {content.map((s) => {
          const rot = s.rotation
            ? `rotate(${s.rotation} ${s.x + s.w / 2} ${s.y + s.h / 2})`
            : undefined
          if (s.type === "ellipse") {
            return (
              <ellipse
                key={s.id}
                cx={s.x + s.w / 2}
                cy={s.y + s.h / 2}
                rx={s.w / 2}
                ry={s.h / 2}
                fill={s.fill}
                opacity={s.opacity}
                transform={rot}
              />
            )
          }
          if (s.type === "text") {
            return (
              <text
                key={s.id}
                x={s.x}
                y={s.y + (s.fontSize ?? 24)}
                fill={s.fill}
                fontSize={Math.max(12, (s.fontSize ?? 24) * 0.7)}
                opacity={s.opacity}
                transform={rot}
              >
                {(s.text ?? "").slice(0, 24)}
              </text>
            )
          }
          return (
            <rect
              key={s.id}
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.type === "line" ? Math.max(2, s.h) : s.h}
              rx={s.type === "line" ? 0 : Math.min(s.radius, 24)}
              fill={s.fill === "transparent" ? "none" : s.fill}
              stroke={s.stroke !== "transparent" ? s.stroke : undefined}
              strokeWidth={s.strokeWidth}
              opacity={s.opacity}
              transform={rot}
            />
          )
        })}
      </svg>
      {content.length === 0 ? (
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
                    shapes={(file.shapes as Shape[]) ?? []}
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
