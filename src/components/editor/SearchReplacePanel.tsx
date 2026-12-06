"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Search, Replace } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function SearchReplacePanel() {
  const revision = useDesignStore((s) => s.revision)
  const shapes = useDesignStore((s) => s.activeFile()?.shapes)
  const replaceInFile = useDesignStore((s) => s.replaceInFile)
  const focusShape = useDesignStore((s) => s.focusShape)
  const [query, setQuery] = useState("")
  const [find, setFind] = useState("")
  const [replace, setReplace] = useState("")
  const [scope, setScope] = useState<"text" | "fill" | "font" | "name">("text")
  const [lastCount, setLastCount] = useState<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const hits = useMemo(() => {
    void revision
    if (!shapes || !query.trim()) return []
    const q = query.trim().toLowerCase()
    return shapes.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.text ?? "").toLowerCase().includes(q) ||
        s.fill.toLowerCase().includes(q) ||
        (s.fontFamily ?? "").toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q),
    )
  }, [query, shapes, revision])

  return (
    <div className="space-y-4 p-1">
      <label className="block space-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          Hľadať vrstvu
          <kbd className="ml-2 rounded border border-[var(--line)] px-1 py-0.5 font-mono text-[9px] text-[var(--muted)]">
            ⌘F
          </kbd>
        </span>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-[var(--muted)]" />
          <input
            ref={inputRef}
            data-editor-search-input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Názov, text, farba, font…"
            className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--ink)] pr-2 pl-8 text-xs outline-none focus:border-[var(--accent)]"
          />
        </div>
      </label>

      <ul className="max-h-48 space-y-1 overflow-auto">
        {query.trim() && hits.length === 0 ? (
          <li className="px-1 py-2 text-[11px] text-[var(--muted)]">
            Žiadne výsledky
          </li>
        ) : null}
        {hits.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => focusShape(s.id)}
              className="w-full rounded-lg border border-[var(--line)] px-2 py-1.5 text-left text-xs transition hover:border-[var(--accent)]/50 hover:bg-[var(--panel-2)]"
            >
              <span className="font-mono text-[9px] uppercase text-[var(--muted)]">
                {s.type}
              </span>{" "}
              <span className="text-[var(--fg)]">{s.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          <Replace className="size-3" />
          Nahradiť v súbore
        </p>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as typeof scope)}
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        >
          <option value="text">Text</option>
          <option value="fill">Presná farba výplne</option>
          <option value="font">Font</option>
          <option value="name">Názov vrstvy</option>
        </select>
        <input
          value={find}
          onChange={(e) => setFind(e.target.value)}
          placeholder="Hľadať"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        />
        <input
          value={replace}
          onChange={(e) => setReplace(e.target.value)}
          placeholder="Nahradiť za"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        />
        <button
          type="button"
          disabled={!find}
          onClick={() => setLastCount(replaceInFile({ scope, find, replace }))}
          className="w-full rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[#121216] disabled:opacity-50"
        >
          Nahradiť všetko
        </button>
        {lastCount !== null && (
          <p className="text-[10px] text-[var(--muted)]">
            {lastCount} aktualizovaných
          </p>
        )}
      </div>
    </div>
  )
}
