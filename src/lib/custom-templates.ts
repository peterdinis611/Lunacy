import type { DesignTemplate } from "@/lib/editor-presets"
import type { Shape } from "@/lib/types"

const STORAGE_KEY = "lunacy_custom_templates"
const EVENT = "lunacy:custom-templates-changed"

export type CustomTemplate = DesignTemplate & {
  custom: true
  createdAt: number
}

function readAll(): CustomTemplate[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CustomTemplate[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(items: CustomTemplate[]) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    window.dispatchEvent(new Event(EVENT))
  } catch {
    /* quota / private mode */
  }
}

export function listCustomTemplates(): CustomTemplate[] {
  return readAll().sort((a, b) => b.createdAt - a.createdAt)
}

export function saveCustomTemplate(input: {
  name: string
  shapes: Shape[]
  category?: string
}): CustomTemplate | null {
  const frames = input.shapes.filter((s) => s.type === "frame")
  const board = frames[0]
  if (!board) return null

  const shapes = input.shapes.map(({ id: _id, ...rest }) => rest) as Omit<
    Shape,
    "id"
  >[]

  const tpl: CustomTemplate = {
    id: `custom-${Date.now().toString(36)}`,
    name: input.name.trim() || "My template",
    category: input.category ?? "Custom",
    w: board.w,
    h: board.h,
    previewBg: board.gradient || board.fill || "#14141a",
    previewAccent: "#ff3270",
    shapes,
    custom: true,
    createdAt: Date.now(),
  }

  const next = [tpl, ...readAll()].slice(0, 40)
  writeAll(next)
  return tpl
}

export function removeCustomTemplate(id: string) {
  writeAll(readAll().filter((t) => t.id !== id))
}

export function subscribeCustomTemplates(cb: () => void) {
  if (typeof window === "undefined") return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb()
  }
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", onStorage)
  }
}
