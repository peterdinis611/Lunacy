import { nanoid } from "nanoid"
import type { DesignFile, DesignPage, Shape } from "./types"

/** Ensure every file has a pages list; migrate legacy multi-board frames → pages. */
export function ensurePages(file: DesignFile): DesignFile {
  if (file.pages && file.pages.length > 0) {
    const pageIds = new Set(file.pages.map((p) => p.id))
    const activePageId =
      file.activePageId && pageIds.has(file.activePageId)
        ? file.activePageId
        : file.pages[0]!.id
    const shapes = file.shapes.map((s) =>
      s.pageId && pageIds.has(s.pageId)
        ? s
        : { ...s, pageId: activePageId },
    )
    return { ...file, activePageId, shapes }
  }

  const frames = file.shapes.filter((s) => s.type === "frame")
  if (frames.length === 0) {
    const page: DesignPage = { id: nanoid(10), name: "Page 1", order: 0 }
    return {
      ...file,
      pages: [page],
      activePageId: page.id,
      shapes: file.shapes.map((s) => ({ ...s, pageId: page.id })),
    }
  }

  // One page per top-level board frame (legacy multi-board).
  const pages: DesignPage[] = frames.map((f, i) => ({
    id: nanoid(10),
    name: f.name || `Page ${i + 1}`,
    order: i,
  }))
  const frameToPage = new Map(
    frames.map((f, i) => [f.id, pages[i]!.id] as const),
  )
  const activeFrameId =
    file.activeBoardId && frameToPage.has(file.activeBoardId)
      ? file.activeBoardId
      : frames[0]!.id
  const activePageId = frameToPage.get(activeFrameId)!

  const shapes = file.shapes.map((s) => {
    if (s.type === "frame" && frameToPage.has(s.id)) {
      return { ...s, pageId: frameToPage.get(s.id), parentId: undefined }
    }
    // Nested content: assign to the overlapping / containing board's page.
    const board = frames.find(
      (f) =>
        s.x >= f.x - 1 &&
        s.y >= f.y - 1 &&
        s.x + s.w <= f.x + f.w + 1 &&
        s.y + s.h <= f.y + f.h + 1,
    )
    const pageId = board
      ? frameToPage.get(board.id)!
      : activePageId
    return {
      ...s,
      pageId,
      parentId: board && s.id !== board.id ? board.id : s.parentId,
    }
  })

  return {
    ...file,
    pages,
    activePageId,
    activeBoardId: activeFrameId,
    shapes,
  }
}

export function shapesOnPage(file: DesignFile, pageId?: string): Shape[] {
  const pid = pageId ?? file.activePageId
  if (!pid || !file.pages?.length) return file.shapes
  return file.shapes.filter((s) => s.pageId === pid || !s.pageId)
}

export function addPage(
  file: DesignFile,
  name?: string,
): { file: DesignFile; pageId: string; boardId: string } {
  const ensured = ensurePages(file)
  const order = ensured.pages!.length
  const pageId = nanoid(10)
  const boardId = nanoid(10)
  const page: DesignPage = {
    id: pageId,
    name: name?.trim() || `Page ${order + 1}`,
    order,
  }
  const board: Shape = {
    id: boardId,
    type: "frame",
    name: page.name,
    x: 80,
    y: 80,
    w: 1440,
    h: 1024,
    fill: "#ffffff",
    stroke: "#343442",
    strokeWidth: 1,
    radius: 0,
    opacity: 1,
    pageId,
    visible: true,
    locked: false,
  }
  return {
    pageId,
    boardId,
    file: {
      ...ensured,
      pages: [...ensured.pages!, page],
      activePageId: pageId,
      activeBoardId: boardId,
      shapes: [...ensured.shapes, board],
      updatedAt: Date.now(),
    },
  }
}

export function nestShapeUnder(
  shapes: Shape[],
  childId: string,
  parentId: string,
): Shape[] {
  if (childId === parentId) return shapes
  const parent = shapes.find((s) => s.id === parentId)
  const child = shapes.find((s) => s.id === childId)
  if (!parent || !child) return shapes
  // Prevent cycles
  let walk: string | undefined = parent.parentId
  while (walk) {
    if (walk === childId) return shapes
    walk = shapes.find((s) => s.id === walk)?.parentId
  }
  return shapes.map((s) =>
    s.id === childId
      ? {
          ...s,
          parentId,
          pageId: parent.pageId ?? s.pageId,
          x: s.x - parent.x,
          y: s.y - parent.y,
        }
      : s,
  )
}

/** Resolve nested local coords to world space. */
export function worldTransform(
  shapes: Shape[],
  id: string,
): { x: number; y: number } {
  const byId = new Map(shapes.map((s) => [s.id, s]))
  let x = 0
  let y = 0
  let cur: Shape | undefined = byId.get(id)
  const seen = new Set<string>()
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    x += cur.x
    y += cur.y
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  return { x, y }
}
