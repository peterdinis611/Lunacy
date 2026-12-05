"use client"

import { useMemo } from "react"
import { Accessibility } from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import { auditShapes } from "@/lib/a11y-audit"

export function A11yPanel() {
  const file = useDesignStore((s) => s.activeFile())
  const board = useDesignStore((s) => s.activeBoard())
  const select = useDesignStore((s) => s.select)

  const issues = useMemo(
    () => auditShapes(file?.shapes ?? [], board?.fill ?? "#ffffff"),
    [file?.shapes, board?.fill],
  )

  return (
    <div className="space-y-3 p-1">
      <div className="flex items-center gap-2">
        <Accessibility className="size-4 text-[var(--accent)]" />
        <p className="text-xs font-medium">
          {issues.length} issue{issues.length === 1 ? "" : "s"}
        </p>
      </div>
      <ul className="space-y-2">
        {issues.map((issue) => (
          <li key={`${issue.shapeId}-${issue.kind}`}>
            <button
              type="button"
              onClick={() => select(issue.shapeId)}
              className={[
                "w-full rounded-xl border px-2 py-2 text-left text-xs",
                issue.severity === "error"
                  ? "border-[var(--accent)]/50 bg-[var(--accent)]/10"
                  : "border-[var(--line)] bg-[var(--ink)]",
              ].join(" ")}
            >
              <p className="font-medium">{issue.name}</p>
              <p className="text-[10px] text-[var(--muted)]">{issue.message}</p>
            </button>
          </li>
        ))}
        {issues.length === 0 && (
          <p className="text-xs text-[var(--muted)]">No accessibility issues detected.</p>
        )}
      </ul>
    </div>
  )
}
