"use client"

import { useState } from "react"
import { Users, X } from "lucide-react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"

export function TeamsDialog({
  fileId,
  open,
  onClose,
}: {
  fileId: string
  open: boolean
  onClose: () => void
}) {
  const orgs = useQuery(api.orgs.listMine)
  const members = useQuery(api.files.listMembers, {
    fileId: fileId as Id<"files">,
  })
  const createOrg = useMutation(api.orgs.create)
  const assignFile = useMutation(api.orgs.assignFile)
  const inviteMember = useMutation(api.files.inviteMember)
  const removeMember = useMutation(api.files.removeMember)
  const [orgName, setOrgName] = useState("")
  const [inviteName, setInviteName] = useState("")
  const [role, setRole] = useState<"editor" | "viewer">("editor")
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Teams & sharing</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg hover:bg-[var(--panel-2)]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4">
          <section className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
              Organizations
            </p>
            <div className="flex gap-2">
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Team name"
                className="h-9 flex-1 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!orgName.trim()) return
                  await createOrg({ name: orgName.trim() })
                  setOrgName("")
                }}
                className="rounded-lg bg-[var(--accent)] px-3 text-xs font-bold text-[#121216]"
              >
                Create
              </button>
            </div>
            <ul className="space-y-1">
              {(orgs ?? []).map((org) => (
                <li
                  key={org.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--line)] px-2 py-1.5 text-xs"
                >
                  <span>
                    {org.name}{" "}
                    <span className="text-[var(--muted)]">({org.role})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void assignFile({
                        fileId: fileId as Id<"files">,
                        orgId: org.id as Id<"orgs">,
                      })
                    }
                    className="text-[var(--accent)]"
                  >
                    Assign file
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
              File members
            </p>
            <div className="flex gap-2">
              <input
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Display name of user"
                className="h-9 flex-1 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-xs"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "editor" | "viewer")}
                className="h-9 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-1 text-xs"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  setError(null)
                  try {
                    await inviteMember({
                      fileId: fileId as Id<"files">,
                      username: inviteName,
                      role,
                    })
                    setInviteName("")
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Invite failed")
                  }
                }}
                className="rounded-lg border border-[var(--line)] px-3 text-xs"
              >
                Invite
              </button>
            </div>
            {error && <p className="text-[11px] text-[var(--accent)]">{error}</p>}
            <ul className="space-y-1">
              {(members ?? []).map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--line)] px-2 py-1.5 text-xs"
                >
                  <span>
                    {m.name} · {m.role}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void removeMember({
                        fileId: fileId as Id<"files">,
                        memberId: m.id as Id<"fileMembers">,
                      })
                    }
                    className="text-[var(--muted)] hover:text-[var(--accent)]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
