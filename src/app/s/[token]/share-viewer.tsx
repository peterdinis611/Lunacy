"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { buildBoardSvg } from "@/lib/export-board"
import type { DesignFile, Shape } from "@/lib/types"
import { BRAND_ACCENT, BRAND_PREFIX, SITE_NAME } from "@/lib/site"
import { PreloadScreen } from "@/components/preload"

export function ShareViewer({
  token,
  embed,
}: {
  token: string
  embed: boolean
}) {
  const data = useQuery(api.shares.getByToken, { token })
  const comments = useQuery(
    api.comments.list,
    data?.fileId ? { fileId: data.fileId as Id<"files"> } : "skip",
  )
  const addComment = useMutation(api.comments.add)
  const [authorName, setAuthorName] = useState("")
  const [body, setBody] = useState("")
  const [shapeId, setShapeId] = useState("")
  const [guestId] = useState(() => `guest-${Math.random().toString(36).slice(2, 10)}`)

  const file = useMemo<DesignFile | null>(() => {
    if (!data) return null
    return {
      id: String(data.fileId),
      name: data.name,
      updatedAt: data.updatedAt,
      shapes: data.shapes as Shape[],
    }
  }, [data])

  const svg = useMemo(() => {
    if (!file) return null
    return buildBoardSvg(file)
  }, [file])

  if (data === undefined) {
    return (
      <PreloadScreen
        label={embed ? "Loading embed…" : "Loading shared board…"}
        variant="shell"
      />
    )
  }

  if (data === null || !file || !svg) {
    return (
      <div className="grid min-h-svh place-items-center bg-[#121216] px-6 text-center">
        <div>
          <p className="text-lg font-semibold text-[var(--fg)]">Link unavailable</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            This share was revoked or never existed.
          </p>
          {!embed && (
            <Link href="/" className="mt-4 inline-block text-[var(--accent)]">
              Back to {SITE_NAME}
            </Link>
          )}
        </div>
      </div>
    )
  }

  const shapes = file.shapes.filter((s) => s.type !== "frame")

  return (
    <div className="min-h-svh bg-[#0e0e12] text-[var(--fg)]">
      {!embed && (
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-bold tracking-tight">
              {BRAND_PREFIX}
              <span className="text-[var(--accent)]">{BRAND_ACCENT}</span>
            </Link>
            <span className="text-sm text-[var(--muted)]">{file.name}</span>
            <span className="rounded-md border border-[var(--line)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
              View only
            </span>
          </div>
        </header>
      )}

      <div className={embed ? "p-0" : "grid gap-6 p-4 lg:grid-cols-[1fr_280px]"}>
        <div
          className="overflow-auto rounded-xl border border-[var(--line)] bg-[#1a1a20] p-4"
          dangerouslySetInnerHTML={{ __html: svg.svg }}
        />

        {!embed && data.commentsEnabled && (
          <aside className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3">
            <h2 className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
              Comments
            </h2>
            <div className="max-h-64 space-y-2 overflow-auto">
              {(comments ?? [])
                .filter((c) => !c.resolvedAt)
                .map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[var(--line)] bg-[var(--ink)] p-2 text-xs"
                  >
                    <p className="font-medium">{c.authorName}</p>
                    <p className="text-[var(--muted)]">{c.body}</p>
                  </div>
                ))}
            </div>
            <input
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name"
              className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
            />
            <select
              value={shapeId}
              onChange={(e) => setShapeId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
            >
              <option value="">Pick a layer…</option>
              {shapes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Comment…"
              rows={3}
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={!body.trim() || !shapeId}
              onClick={async () => {
                await addComment({
                  fileId: data.fileId as Id<"files">,
                  shapeId,
                  body,
                  authorName: authorName || "Guest",
                  guestId,
                  shareToken: token,
                })
                setBody("")
              }}
              className="w-full rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[#121216] disabled:opacity-50"
            >
              Post comment
            </button>
          </aside>
        )}
      </div>
    </div>
  )
}
