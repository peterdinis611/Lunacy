"use client"

import { useState } from "react"
import { Bell } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"

export function NotificationsBell() {
  const rows = useQuery(api.notifications.listMine)
  const markRead = useMutation(api.notifications.markRead)
  const markAll = useMutation(api.notifications.markAllRead)
  const [open, setOpen] = useState(false)
  const unread = (rows ?? []).filter((r) => !r.readAt).length

  return (
    <div className="relative">
      <button
        type="button"
        title="Notifications"
        onClick={() => setOpen((v) => !v)}
        className="editor-icon-btn relative"
      >
        <Bell className="size-3.5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid size-3.5 place-items-center rounded-full bg-[var(--accent)] text-[8px] font-bold text-[#121216]">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-72 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] p-2 shadow-2xl">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-semibold">Notifications</p>
            <button
              type="button"
              onClick={() => void markAll()}
              className="text-[10px] text-[var(--muted)] hover:text-[var(--fg)]"
            >
              Mark all read
            </button>
          </div>
          <ul className="max-h-64 space-y-1 overflow-auto">
            {(rows ?? []).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() =>
                    void markRead({ id: r.id as Id<"notifications"> })
                  }
                  className={[
                    "w-full rounded-lg px-2 py-1.5 text-left text-[11px]",
                    r.readAt ? "text-[var(--muted)]" : "bg-[var(--accent)]/10",
                  ].join(" ")}
                >
                  <p className="font-medium">{r.fromName}</p>
                  <p>{r.body}</p>
                </button>
              </li>
            ))}
            {(rows?.length ?? 0) === 0 && (
              <p className="px-2 py-3 text-[11px] text-[var(--muted)]">
                No notifications
              </p>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
