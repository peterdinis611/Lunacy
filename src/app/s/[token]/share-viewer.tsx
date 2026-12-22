"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { buildBoardSvg } from "@/lib/export-board"
import type { DesignFile, PrototypeLink, Shape } from "@/lib/types"
import { BrandLockup } from "@/components/brand/BrandMark"
import { SITE_NAME } from "@/lib/site"
import { PreloadScreen } from "@/components/preload"

function hostBoard(shapes: Shape[], target: Shape | undefined) {
  if (!target) return shapes.find((s) => s.type === "frame")
  if (target.type === "frame") return target
  return (
    shapes.find(
      (s) =>
        s.type === "frame" &&
        target.x >= s.x &&
        target.y >= s.y &&
        target.x + target.w <= s.x + s.w + 1 &&
        target.y + target.h <= s.y + s.h + 1,
    ) ?? shapes.find((s) => s.type === "frame")
  )
}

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
    data?.fileId
      ? { fileId: data.fileId as Id<"files">, shareToken: token }
      : "skip",
  )
  const addComment = useMutation(api.comments.add)
  const [authorName, setAuthorName] = useState("")
  const [body, setBody] = useState("")
  const [shapeId, setShapeId] = useState("")
  const [guestId] = useState(() => `guest-${Math.random().toString(36).slice(2, 10)}`)
  const [boardId, setBoardId] = useState<string | null>(null)

  const file = useMemo<DesignFile | null>(() => {
    if (!data) return null
    return {
      id: String(data.fileId),
      name: data.name,
      updatedAt: data.updatedAt,
      shapes: data.shapes as Shape[],
      tokens: data.tokens,
      prototypeLinks: data.prototypeLinks as PrototypeLink[],
      pages: data.pages,
      activeBoardId: boardId ?? data.activeBoardId,
      tokenMode: data.tokenMode,
    }
  }, [data, boardId])

  const frames = file?.shapes.filter((s) => s.type === "frame") ?? []
  const links = file?.prototypeLinks ?? []

  const svg = useMemo(() => {
    if (!file) return null
    return buildBoardSvg(file)
  }, [file])

  function goTo(targetId: string) {
    if (!file) return
    const target = file.shapes.find((s) => s.id === targetId)
    const board = hostBoard(file.shapes, target)
    if (board) setBoardId(board.id)
  }

  useEffect(() => {
    if (!file) return
    const onKey = (e: KeyboardEvent) => {
      if (frames.length === 0) return
      const current = file.activeBoardId ?? frames[0]?.id
      const index = Math.max(
        0,
        frames.findIndex((f) => f.id === current),
      )
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        const next = frames[(index + 1) % frames.length]
        if (next) setBoardId(next.id)
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const prev = frames[(index - 1 + frames.length) % frames.length]
        if (prev) setBoardId(prev.id)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [file, frames])

  useEffect(() => {
    const timers = links
      .filter((link) => link.trigger === "delay")
      .map((link) =>
        window.setTimeout(() => goTo(link.toShapeId), link.delayMs ?? 800),
      )
    return () => timers.forEach((id) => window.clearTimeout(id))
    // Restart delay links when the visible board changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file?.activeBoardId, links])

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
  const activeBoard =
    frames.find((f) => f.id === file.activeBoardId) ?? frames[0] ?? null

  return (
    <div className="min-h-svh bg-[#0e0e12] text-[var(--fg)]">
      {!embed && (
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center">
              <BrandLockup size="sm" />
            </Link>
            <span className="text-sm text-[var(--muted)]">{file.name}</span>
            <span className="rounded-md border border-[var(--line)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--muted)]">
              View only
            </span>
            <span className="font-mono text-[10px] text-[var(--muted)]">
              ← → boards
            </span>
          </div>
        </header>
      )}

      <div className={embed ? "p-0" : "grid gap-6 p-4 lg:grid-cols-[1fr_280px]"}>
        <div className="relative overflow-auto rounded-xl border border-[var(--line)] bg-[#1a1a20] p-4">
          <div dangerouslySetInnerHTML={{ __html: svg.svg }} />
          {activeBoard &&
            links.map((link) => {
              const from = file.shapes.find((s) => s.id === link.fromShapeId)
              if (!from) return null
              const onBoard =
                from.id === activeBoard.id ||
                (from.x >= activeBoard.x &&
                  from.y >= activeBoard.y &&
                  from.x + from.w <= activeBoard.x + activeBoard.w + 1 &&
                  from.y + from.h <= activeBoard.y + activeBoard.h + 1)
              if (!onBoard) return null
              return (
                <button
                  key={link.id}
                  type="button"
                  title={link.label || link.trigger}
                  onClick={() => {
                    if (link.trigger === "click") goTo(link.toShapeId)
                  }}
                  onMouseEnter={() => {
                    if (link.trigger === "hover") goTo(link.toShapeId)
                  }}
                  className="absolute rounded-md border-2 border-[var(--accent)]/70 bg-[var(--accent)]/10"
                  style={{
                    left: 16 + (from.x - activeBoard.x),
                    top: 16 + (from.y - activeBoard.y),
                    width: from.w,
                    height: from.h,
                  }}
                />
              )
            })}
        </div>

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
