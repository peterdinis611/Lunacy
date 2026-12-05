"use client"

import { useMemo, useState } from "react"
import { Search, Replace } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function SearchReplacePanel() {
  const searchShapes = useDesignStore((s) => s.searchShapes)
  const replaceInFile = useDesignStore((s) => s.replaceInFile)
  const select = useDesignStore((s) => s.select)
  const [query, setQuery] = useState("")
  const [find, setFind] = useState("")
  const [replace, setReplace] = useState("")
  const [scope, setScope] = useState<"text" | "fill" | "font" | "name">("text")
  const [lastCount, setLastCount] = useState<number | null>(null)

  const hits = useMemo(() => searchShapes(query), [query, searchShapes])

  return (
    <div className="space-y-4 p-1">
      <label className="block space-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Find layer
        </span>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-[var(--muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, text, color, font…"
            className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-2 pl-8 text-xs"
          />
        </div>
      </label>

      <ul className="max-h-40 space-y-1 overflow-auto">
        {hits.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => select(s.id)}
              className="w-full rounded-lg border border-[var(--line)] px-2 py-1.5 text-left text-xs hover:border-[var(--accent)]/50"
            >
              <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
                {s.type}
              </span>{" "}
              {s.name}
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          <Replace className="size-3" />
          Replace across file
        </p>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as typeof scope)}
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        >
          <option value="text">Text content</option>
          <option value="fill">Exact fill color</option>
          <option value="font">Font family</option>
          <option value="name">Layer name</option>
        </select>
        <input
          value={find}
          onChange={(e) => setFind(e.target.value)}
          placeholder="Find"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        />
        <input
          value={replace}
          onChange={(e) => setReplace(e.target.value)}
          placeholder="Replace with"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        />
        <button
          type="button"
          disabled={!find}
          onClick={() => setLastCount(replaceInFile({ scope, find, replace }))}
          className="w-full rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[#121216] disabled:opacity-50"
        >
          Replace all
        </button>
        {lastCount !== null && (
          <p className="text-[10px] text-[var(--muted)]">{lastCount} updated</p>
        )}
      </div>
    </div>
  )
}
