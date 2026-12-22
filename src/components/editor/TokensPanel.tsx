"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { useDesignStore } from "@/store/design-store"
import type { TokenKind } from "@/lib/types"

export function TokensPanel() {
  const file = useDesignStore((s) => s.activeFile())
  const upsertDesignToken = useDesignStore((s) => s.upsertDesignToken)
  const setTokenMode = useDesignStore((s) => s.setTokenMode)
  const removeDesignToken = useDesignStore((s) => s.removeDesignToken)
  const bindShapeToken = useDesignStore((s) => s.bindShapeToken)
  const selectedId = useDesignStore((s) => s.selectedId)
  const selectedShape = useDesignStore((s) => s.selectedShape())
  const [name, setName] = useState("accent")
  const [kind, setKind] = useState<TokenKind>("color")
  const [value, setValue] = useState("#ff3270")
  const [valueDark, setValueDark] = useState("#ffd0de")

  const tokens = file?.tokens ?? []
  const mode = file?.tokenMode ?? "light"

  return (
    <div className="space-y-4 p-1">
      <p className="text-[11px] leading-relaxed text-[var(--muted)]">
        Design tokens bind colors, fonts, radius to layers. Light and dark values follow the file mode.
      </p>
      <div className="flex gap-1 rounded-xl border border-[var(--line)] p-1">
        {(["light", "dark"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTokenMode(id)}
            className={`flex-1 rounded-lg py-1.5 text-[11px] capitalize ${
              mode === id
                ? "bg-[var(--accent)] font-bold text-[#121216]"
                : "text-[var(--muted)]"
            }`}
          >
            {id}
          </button>
        ))}
      </div>

      <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-3">
        <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]">
          New token
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
        />
        <div className="flex gap-2">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as TokenKind)}
            className="h-8 flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 text-xs"
          >
            <option value="color">Color</option>
            <option value="font">Font</option>
            <option value="spacing">Spacing</option>
            <option value="radius">Radius</option>
          </select>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Light"
            className="h-8 flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 font-mono text-xs"
          />
        </div>
        <input
          value={valueDark}
          onChange={(e) => setValueDark(e.target.value)}
          placeholder="Dark value"
          className="h-8 w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 font-mono text-xs"
        />
        <button
          type="button"
          onClick={() => {
            upsertDesignToken({ name, kind, value, valueDark })
            setName("")
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[#121216]"
        >
          <Plus className="size-3.5" />
          Add token
        </button>
      </div>

      <div className="space-y-2">
        {tokens.map((token) => (
          <div
            key={token.id}
            className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--ink)] p-2"
          >
            {token.kind === "color" ? (
              <span
                className="size-7 shrink-0 rounded-md border border-white/15"
                style={{ background: token.value }}
              />
            ) : (
              <span className="grid size-7 place-items-center rounded-md border border-[var(--line)] font-mono text-[9px]">
                {token.kind.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{token.name}</p>
              <p className="truncate font-mono text-[10px] text-[var(--muted)]">
                {mode === "dark" && token.valueDark ? token.valueDark : token.value}
              </p>
            </div>
            {selectedId && selectedShape?.type !== "frame" && token.kind === "color" && (
              <button
                type="button"
                title="Bind fill"
                onClick={() => bindShapeToken(selectedId, "fillToken", token.id)}
                className="rounded border border-[var(--line)] px-1.5 py-1 text-[10px] hover:border-[var(--accent)]"
              >
                Fill
              </button>
            )}
            {selectedId && token.kind === "font" && (
              <button
                type="button"
                title="Bind font"
                onClick={() => bindShapeToken(selectedId, "fontToken", token.id)}
                className="rounded border border-[var(--line)] px-1.5 py-1 text-[10px]"
              >
                Font
              </button>
            )}
            {selectedId && token.kind === "radius" && (
              <button
                type="button"
                onClick={() => bindShapeToken(selectedId, "radiusToken", token.id)}
                className="rounded border border-[var(--line)] px-1.5 py-1 text-[10px]"
              >
                R
              </button>
            )}
            <button
              type="button"
              onClick={() => removeDesignToken(token.id)}
              className="text-[var(--muted)] hover:text-[var(--accent)]"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        {tokens.length === 0 && (
          <p className="text-xs text-[var(--muted)]">No tokens yet.</p>
        )}
      </div>
    </div>
  )
}
