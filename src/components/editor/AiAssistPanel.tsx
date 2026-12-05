"use client"

import { useState } from "react"
import { Sparkles } from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function AiAssistPanel() {
  const aiRenameLayers = useDesignStore((s) => s.aiRenameLayers)
  const aiFillCopy = useDesignStore((s) => s.aiFillCopy)
  const aiLayoutBoard = useDesignStore((s) => s.aiLayoutBoard)
  const aiInsertFromPrompt = useDesignStore((s) => s.aiInsertFromPrompt)
  const [prompt, setPrompt] = useState("card with title")

  return (
    <div className="space-y-3 p-1">
      <p className="text-[11px] text-[var(--muted)]">
        Local AI helpers (heuristics) — rename, copy, layout, generate from prompt.
      </p>
      <button
        type="button"
        onClick={() => aiRenameLayers()}
        className="w-full rounded-xl border border-[var(--line)] py-2 text-xs hover:border-[var(--accent)]/50"
      >
        Rename all layers
      </button>
      <button
        type="button"
        onClick={() => aiFillCopy()}
        className="w-full rounded-xl border border-[var(--line)] py-2 text-xs hover:border-[var(--accent)]/50"
      >
        Fill selected text with copy
      </button>
      <button
        type="button"
        onClick={() => aiLayoutBoard()}
        className="w-full rounded-xl border border-[var(--line)] py-2 text-xs hover:border-[var(--accent)]/50"
      >
        Auto-layout board children
      </button>
      <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--muted)]">
          <Sparkles className="size-3" />
          Generate
        </p>
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
          placeholder="button / card …"
        />
        <button
          type="button"
          onClick={() => aiInsertFromPrompt(prompt)}
          className="w-full rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[#121216]"
        >
          Insert from prompt
        </button>
      </div>
    </div>
  )
}
