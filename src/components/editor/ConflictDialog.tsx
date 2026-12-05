"use client"

import { AlertTriangle } from "lucide-react"
import type { Shape } from "@/lib/types"

export function ConflictDialog({
  open,
  remoteShapes,
  onKeepLocal,
  onTakeRemote,
  onMerge,
}: {
  open: boolean
  remoteShapes: Shape[]
  onKeepLocal: () => void
  onTakeRemote: () => void
  onMerge: () => void
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] p-5 shadow-2xl">
        <div className="mb-3 flex items-center gap-2 text-[var(--warn)]">
          <AlertTriangle className="size-5" />
          <h2 className="text-lg font-semibold text-[var(--fg)]">Sync conflict</h2>
        </div>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Remote file changed while you were editing ({remoteShapes.length} layers
          on server). Choose how to resolve.
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onKeepLocal}
            className="rounded-xl bg-[var(--accent)] py-2.5 text-sm font-bold text-[#121216]"
          >
            Keep local (overwrite remote)
          </button>
          <button
            type="button"
            onClick={onTakeRemote}
            className="rounded-xl border border-[var(--line-strong)] py-2.5 text-sm"
          >
            Take remote
          </button>
          <button
            type="button"
            onClick={onMerge}
            className="rounded-xl border border-[var(--line)] py-2.5 text-sm text-[var(--muted)]"
          >
            Merge (local locks win)
          </button>
        </div>
      </div>
    </div>
  )
}
