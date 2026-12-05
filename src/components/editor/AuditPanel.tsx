"use client"

import { useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { ScrollText } from "lucide-react"

export function AuditPanel({ fileId }: { fileId: string }) {
  const rows = useQuery(api.audit.listForFile, {
    fileId: fileId as Id<"files">,
  })

  return (
    <div className="space-y-3 p-1">
      <div className="flex items-center gap-2">
        <ScrollText className="size-4 text-[var(--accent)]" />
        <p className="text-xs font-medium">Activity</p>
      </div>
      <ul className="max-h-80 space-y-2 overflow-auto">
        {(rows ?? []).map((r) => (
          <li
            key={r.id}
            className="rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 py-1.5 text-xs"
          >
            <p className="font-medium">
              {r.userName} · {r.action}
            </p>
            <p className="font-mono text-[9px] text-[var(--muted)]">
              {new Date(r.createdAt).toLocaleString()}
            </p>
          </li>
        ))}
        {(rows?.length ?? 0) === 0 && (
          <p className="text-xs text-[var(--muted)]">No audit events yet.</p>
        )}
      </ul>
    </div>
  )
}
