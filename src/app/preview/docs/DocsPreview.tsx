"use client"

import { BrandLockup } from "@/components/brand/BrandMark"
import { SafeSvg } from "@/components/SafeSvg"
import { buildBoardSvg } from "@/lib/export-board"
import type { DesignFile } from "@/lib/types"
import {
  Check,
  Cloud,
  Download,
  FilePlus2,
  Link2,
  Search,
  Users,
} from "lucide-react"

const DEMO_FILE: DesignFile = {
  id: "demo",
  name: "Product launch",
  updatedAt: Date.now(),
  shapes: [
    {
      id: "frame-1",
      type: "frame",
      name: "Board 01",
      x: 80,
      y: 60,
      w: 720,
      h: 480,
      fill: "#ffffff",
      stroke: "#e4e4ec",
      strokeWidth: 1,
      opacity: 1,
      radius: 0,
    },
    {
      id: "rect-1",
      type: "rect",
      name: "Hero panel",
      x: 140,
      y: 120,
      w: 280,
      h: 160,
      fill: "#ff3270",
      stroke: "transparent",
      strokeWidth: 0,
      opacity: 1,
      radius: 16,
      pageId: "page-1",
    },
    {
      id: "ell-1",
      type: "ellipse",
      name: "Accent",
      x: 460,
      y: 150,
      w: 140,
      h: 140,
      fill: "#31efb8",
      stroke: "transparent",
      strokeWidth: 0,
      opacity: 1,
      radius: 0,
      pageId: "page-1",
    },
    {
      id: "text-1",
      type: "text",
      name: "Title",
      x: 160,
      y: 320,
      w: 400,
      h: 48,
      fill: "#121216",
      stroke: "transparent",
      strokeWidth: 0,
      opacity: 1,
      radius: 0,
      text: "SVG editor in the browser",
      fontSize: 28,
      fontWeight: 700,
      fontFamily: "Outfit",
      pageId: "page-1",
    },
  ],
}

export function DocsPreview({ view }: { view: "workspace" | "editor" }) {
  if (view === "workspace") {
    return (
      <div className="app-shell min-h-svh bg-[var(--ink)] text-[var(--fg)]">
        <header className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <BrandLockup size="sm" />
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-bold text-[#121216]"
          >
            <FilePlus2 className="size-4" />
            New file
          </button>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">
          <h1 className="text-2xl font-bold tracking-tight">Your files</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Cloud designs synced with Convex. Open a board to edit.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {["Product launch", "Icon set", "Landing hero"].map((name, i) => (
              <div
                key={name}
                className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4"
              >
                <div className="mb-3 aspect-[4/3] overflow-hidden rounded-xl bg-[#0e0e12]">
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        i === 0
                          ? "linear-gradient(135deg,#ff3270 0%,#121216 55%,#31efb8 100%)"
                          : i === 1
                            ? "linear-gradient(160deg,#38bdf8,#121216 60%)"
                            : "linear-gradient(200deg,#ffb020,#121216 50%)",
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{name}</span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    Edited today
                  </span>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    )
  }

  const { svg, width, height } = buildBoardSvg(DEMO_FILE)

  return (
    <div className="app-shell flex h-svh flex-col bg-[var(--ink)] text-[var(--fg)]">
      <header className="editor-top flex items-center justify-between gap-3 border-b border-[var(--line)] px-3 py-2">
        <div className="flex items-center gap-3">
          <BrandLockup size="sm" />
          <span className="rounded-md border border-[var(--line)] px-2 py-1 text-xs text-[var(--muted)]">
            File
          </span>
          <input
            readOnly
            value={DEMO_FILE.name}
            className="h-8 w-44 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2 text-sm font-medium text-[var(--fg)]"
          />
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--panel-2)] px-2 py-1 text-[10px] font-medium text-[var(--accent-2)]">
            <Cloud className="size-3" />
            Saved
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2 py-1">
            <span className="flex -space-x-1.5">
              {["#ff3270", "#31efb8", "#38bdf8"].map((c) => (
                <span
                  key={c}
                  className="size-5 rounded-full border border-[var(--ink)]"
                  style={{ background: c }}
                />
              ))}
            </span>
            <Users className="size-3.5 text-[var(--muted)]" />
            <span className="font-mono text-[10px] text-[var(--muted)]">3</span>
          </span>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--line)] px-2 text-xs"
          >
            <Link2 className="size-3.5" />
            Invite
          </button>
          <button type="button" className="editor-icon-btn">
            <Search className="size-3.5" />
          </button>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-bold text-[#121216]"
          >
            <Download className="size-3.5" />
            Export
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-56 shrink-0 border-r border-[var(--line)] bg-[var(--panel)] p-3 md:block">
          <p className="mb-2 font-mono text-[10px] tracking-wide text-[var(--muted)] uppercase">
            Layers
          </p>
          <ul className="space-y-1 text-xs">
            {DEMO_FILE.shapes
              .filter((s) => s.type !== "frame")
              .map((s) => (
                <li
                  key={s.id}
                  className="rounded-md px-2 py-1.5 text-[var(--fg)] hover:bg-[var(--panel-2)]"
                >
                  {s.name}
                </li>
              ))}
          </ul>
        </aside>

        <main className="relative min-w-0 flex-1 overflow-hidden bg-[#0e0e12]">
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "linear-gradient(#2a2a35 1px, transparent 1px), linear-gradient(90deg, #2a2a35 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <div
            className="absolute top-10 left-1/2 max-w-[90%] -translate-x-1/2 overflow-hidden rounded-lg bg-white shadow-2xl"
            style={{ width, height: Math.min(height, 520) }}
          >
            <SafeSvg
              svg={svg}
              alt="Docs preview"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-md bg-[#121216]/85 px-2 py-1 text-[10px] text-white/80">
            <Check className="size-3 text-[#31efb8]" />
            Soft collab · shape ops
          </div>
        </main>

        <aside className="hidden w-64 shrink-0 border-l border-[var(--line)] bg-[var(--panel)] p-3 lg:block">
          <p className="mb-2 font-mono text-[10px] tracking-wide text-[var(--muted)] uppercase">
            Properties
          </p>
          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">Fill</span>
              <div className="flex items-center gap-2">
                <span
                  className="size-6 rounded border border-[var(--line)]"
                  style={{ background: "#ff3270" }}
                />
                <span className="font-mono">#ff3270</span>
              </div>
            </label>
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">Size</span>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <span className="rounded border border-[var(--line)] px-2 py-1">
                  W 280
                </span>
                <span className="rounded border border-[var(--line)] px-2 py-1">
                  H 160
                </span>
              </div>
            </label>
          </div>
        </aside>
      </div>
    </div>
  )
}
