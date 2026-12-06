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
    title: "Úpravy",
    items: [
      { hotkey: "Mod+Z", label: "Späť" },
      { hotkey: "Mod+Shift+Z", label: "Znova" },
      { hotkey: "Mod+D", label: "Duplikovať výber / board" },
      { hotkey: "Mod+F", label: "Hľadať vrstvy" },
      { hotkey: "Mod+C", label: "Kopírovať" },
      { hotkey: "Mod+V", label: "Vložiť" },
      { hotkey: "Mod+Shift+C", label: "Kopírovať štýl" },
      { hotkey: "Mod+Shift+V", label: "Vložiť štýl" },
      { hotkey: "Backspace", label: "Zmazať výber" },
      { hotkey: "Escape", label: "Zrušiť výber" },
    ],
  },
  {
    title: "Nástroje",
    items: [
      { hotkey: "V", label: "Výber" },
      { hotkey: "H", label: "Ruka / Pan" },
      { hotkey: "I", label: "Eyedropper" },
      { hotkey: "P", label: "Pero" },
      { hotkey: "R", label: "Obdĺžnik" },
      { hotkey: "O", label: "Elipsa" },
      { hotkey: "T", label: "Text" },
      { hotkey: "S", label: "Hviezda" },
      { hotkey: "A", label: "Šípka" },
      { hotkey: "L", label: "Vrstvy" },
    ],
  },
  {
    title: "Photoshop-like",
    items: [
      { hotkey: "F", label: "Flip H" },
      { hotkey: "Shift+F", label: "Flip V" },
      { hotkey: "Mod+I", label: "Invertovať farby" },
      { hotkey: "Mod+Shift+U", label: "Desaturate" },
      { hotkey: "Mod+]", label: "Dopredu" },
      { hotkey: "Mod+[", label: "Dozadu" },
      { hotkey: "Mod+Shift+ArrowUp", label: "Navrch" },
      { hotkey: "Mod+Shift+ArrowDown", label: "Naspodok" },
      { hotkey: "Mod+;", label: "Mriežka" },
      { hotkey: "Mod+'", label: "Vodítka" },
    ],
  },
  {
    title: "Zobrazenie",
    items: [
      { hotkey: "Mod+=", label: "Priblížiť" },
      { hotkey: "Mod+-", label: "Oddialiť" },
      { hotkey: "Mod+0", label: "100%" },
      { hotkey: "Mod+1", label: "Prispôsobiť" },
      { hotkey: "Mod+/", label: "Skratky" },
      { hotkey: "ArrowLeft", label: "Posun 1 px" },
      { hotkey: "Shift+ArrowLeft", label: "Posun 10 px" },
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
        aria-label="Klávesové skratky"
        className="max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Keyboard className="size-4 text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--fg)]">Klávesové skratky</h2>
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
