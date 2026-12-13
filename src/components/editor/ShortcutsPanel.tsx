"use client"

import {
  HotkeysProvider,
  useFormatForDisplay,
  useHotkey,
} from "@tanstack/react-hotkeys"
import { Keyboard, X } from "lucide-react"
import type { HotkeyChord } from "@tanstack/react-hotkeys"

const GROUPS: { title: string; items: { hotkey: HotkeyChord | HotkeyChord[]; label: string }[] }[] = [
  {
    title: "Edit",
    items: [
      { hotkey: "Mod+Z", label: "Undo" },
      { hotkey: "Mod+Shift+Z", label: "Redo" },
      { hotkey: "Mod+D", label: "Duplicate selection / board" },
      { hotkey: "Mod+F", label: "Find layers" },
      { hotkey: "Mod+C", label: "Copy" },
      { hotkey: "Mod+V", label: "Paste" },
      { hotkey: "Mod+Shift+C", label: "Copy style" },
      { hotkey: "Mod+Shift+V", label: "Paste style" },
      { hotkey: "Backspace", label: "Delete selection" },
      { hotkey: "Escape", label: "Deselect" },
    ],
  },
  {
    title: "Tools",
    items: [
      { hotkey: "V", label: "Select" },
      { hotkey: "H", label: "Hand / Pan" },
      { hotkey: "I", label: "Eyedropper" },
      { hotkey: "P", label: "Pen" },
      { hotkey: "R", label: "Rectangle" },
      { hotkey: "O", label: "Ellipse" },
      { hotkey: "T", label: "Text" },
      { hotkey: "S", label: "Star" },
      { hotkey: "A", label: "Arrow" },
      { hotkey: "L", label: "Layers" },
    ],
  },
  {
    title: "Photoshop-like",
    items: [
      { hotkey: "F", label: "Flip H" },
      { hotkey: "Shift+F", label: "Flip V" },
      { hotkey: "Mod+I", label: "Invert colors" },
      { hotkey: "Mod+Shift+U", label: "Desaturate" },
      { hotkey: "Mod+]", label: "Bring forward" },
      { hotkey: "Mod+[", label: "Send backward" },
      { hotkey: "Mod+Shift+ArrowUp", label: "Bring to front" },
      { hotkey: "Mod+Shift+ArrowDown", label: "Send to back" },
      { hotkey: "Mod+;", label: "Grid" },
      { hotkey: "Mod+'", label: "Guides" },
    ],
  },
  {
    title: "View",
    items: [
      { hotkey: "Mod+=", label: "Zoom in" },
      { hotkey: "Mod+-", label: "Zoom out" },
      { hotkey: "Mod+0", label: "100%" },
      { hotkey: "Mod+1", label: "Fit" },
      { hotkey: "Mod+/", label: "Shortcuts" },
      { hotkey: "ArrowLeft", label: "Nudge 1 px" },
      { hotkey: "Shift+ArrowLeft", label: "Nudge 10 px" },
    ],
  },
]

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const format = useFormatForDisplay()
  useHotkey("Escape", onClose)

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-label="Keyboard shortcuts"
        className="max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Keyboard className="size-4 text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--fg)]">Keyboard shortcuts</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--panel-2)] hover:text-[var(--fg)]"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="scrollbar-thin grid max-h-[calc(85vh-52px)] gap-4 overflow-y-auto p-4 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                {group.title}
              </h3>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--ink)] px-2.5 py-1.5"
                  >
                    <span className="text-xs text-[var(--fg)]">{item.label}</span>
                    <kbd className="rounded-md border border-[var(--line-strong)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted-foreground)]">
                      {format(item.hotkey)}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ShortcutsPanel({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  if (!open) return null
  return (
    <HotkeysProvider scope="shortcuts-panel" exclusive>
      <ShortcutsDialog onClose={onClose} />
    </HotkeysProvider>
  )
}
