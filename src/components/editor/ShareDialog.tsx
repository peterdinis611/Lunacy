"use client"

import { useMemo, useState } from "react"
import { Check, Copy, Link2, Link2Off, X } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"

export function ShareDialog({
  fileId,
  open,
  onClose,
}: {
  fileId: string
  open: boolean
  onClose: () => void
}) {
  const shares = useQuery(api.shares.listForFile, {
    fileId: fileId as Id<"files">,
  })
  const createShare = useMutation(api.shares.create)
  const revokeShare = useMutation(api.shares.revoke)
  const recordAudit = useMutation(api.audit.record)
  const me = useQuery(api.users.me)
  const [copied, setCopied] = useState<"link" | "embed" | null>(null)
  const [busy, setBusy] = useState(false)

  const active = shares?.[0]
  const origin =
    typeof window !== "undefined" ? window.location.origin : ""
  const shareUrl = active ? `${origin}/s/${active.token}` : ""
  const embedSnippet = useMemo(() => {
    if (!shareUrl) return ""
    return `<iframe src="${shareUrl}/embed" width="720" height="480" style="border:0;border-radius:8px" allowfullscreen></iframe>`
  }, [shareUrl])

  if (!open) return null

  async function ensureLink() {
    setBusy(true)
    try {
      await createShare({ fileId: fileId as Id<"files"> })
      await recordAudit({
        fileId: fileId as Id<"files">,
        action: "share.create",
        userName: me?.name || me?.username || "You",
      })
    } finally {
      setBusy(false)
    }
  }

  async function copy(text: string, kind: "link" | "embed") {
    await navigator.clipboard.writeText(text)
    setCopied(kind)
    window.setTimeout(() => setCopied(null), 1600)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--fg)]">Share</h2>
            <p className="text-xs text-[var(--muted)]">
              View-only public link. Guests cannot edit.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
          >
            <X className="size-4" />
          </button>
        </div>

        {!active ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void ensureLink()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-bold text-[#121216] disabled:opacity-60"
          >
            <Link2 className="size-4" />
            Create public link
          </button>
        ) : (
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
                Public link
              </span>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  className="h-10 flex-1 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-3 text-xs text-[var(--fg)]"
                />
                <button
                  type="button"
                  onClick={() => void copy(shareUrl, "link")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)]"
                >
                  {copied === "link" ? (
                    <Check className="size-3.5 text-[var(--accent-2)]" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  Copy
                </button>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
                Embed
              </span>
              <div className="flex gap-2">
                <textarea
                  readOnly
                  value={embedSnippet}
                  rows={3}
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] px-3 py-2 font-mono text-[10px] text-[var(--fg)]"
                />
              </div>
              <button
                type="button"
                onClick={() => void copy(embedSnippet, "embed")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)] hover:border-[var(--accent)]"
              >
                {copied === "embed" ? (
                  <Check className="size-3.5 text-[var(--accent-2)]" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                Copy embed code
              </button>
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-3 py-2.5 text-xs">
              <span>
                <span className="block font-medium text-[var(--fg)]">
                  Guest comments
                </span>
                <span className="text-[var(--muted)]">
                  Allow viewers to pin comments on layers
                </span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(active.commentsEnabled)}
                onChange={(e) =>
                  void createShare({
                    fileId: fileId as Id<"files">,
                    commentsEnabled: e.target.checked,
                  })
                }
                className="size-4 accent-[var(--accent)]"
              />
            </label>

            <button
              type="button"
              onClick={() => void revokeShare({ fileId: fileId as Id<"files"> })}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] px-4 py-2.5 text-sm text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
            >
              <Link2Off className="size-4" />
              Revoke link
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
