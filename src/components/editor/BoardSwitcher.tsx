"use client"

import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import {
  Check,
  Copy,
  LayoutTemplate,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react"
import { useDesignStore } from "@/store/design-store"

export function BoardSwitcher({ onFocusBoard }: { onFocusBoard?: () => void }) {
  const shapes = useDesignStore((s) => s.activeFile()?.shapes)
  const activeBoardId = useDesignStore((s) => s.activeFile()?.activeBoardId)
  const activeBreakpoint = useDesignStore(
    (s) => s.activeFile()?.activeBreakpoint,
  )
  const setActiveBoard = useDesignStore((s) => s.setActiveBoard)
  const addBoard = useDesignStore((s) => s.addBoard)
  const duplicateBoard = useDesignStore((s) => s.duplicateBoard)
  const removeBoard = useDesignStore((s) => s.removeBoard)
  const renameBoard = useDesignStore((s) => s.renameBoard)

  const boards = useMemo(
    () => (shapes ?? []).filter((s) => s.type === "frame"),
    [shapes],
  )
  const activeBoard = useMemo(() => {
    if (activeBoardId) {
      const current = boards.find((s) => s.id === activeBoardId)
      if (current) return current
    }
    if (activeBreakpoint) {
      const match = boards.find((s) => s.breakpoint === activeBreakpoint)
      if (match) return match
    }
    return boards[0] ?? null
  }, [boards, activeBoardId, activeBreakpoint])

  const [open, setOpen] = useState(false)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
        setMenuId(null)
        setRenamingId(null)
      }
    }
    // click (not mousedown) so button onClick handlers fire first
    window.addEventListener("click", close)
    return () => window.removeEventListener("click", close)
  }, [open])

  if (!activeBoard) return null

  const focusBoard = (id: string, closeMenu = true) => {
    setActiveBoard(id)
    if (closeMenu) setOpen(false)
    setMenuId(null)
    requestAnimationFrame(() => onFocusBoard?.())
  }

  const startRename = (id: string, name: string) => {
    setRenamingId(id)
    setRenameValue(name)
    setMenuId(null)
  }

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      renameBoard(renamingId, renameValue)
    }
    setRenamingId(null)
  }

  const handleAdd = (e: ReactMouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const id = addBoard({
      name: `Board ${boards.length + 1}`,
      w: activeBoard.w,
      h: activeBoard.h,
      fill: activeBoard.fill || "#ffffff",
    })
    if (!id) return
    setMenuId(null)
    // Keep menu open so the new board is visible in the list
    requestAnimationFrame(() => onFocusBoard?.())
  }

  return (
    <div ref={rootRef} className="editor-boards">
      <button
        type="button"
        className="editor-boards-trigger"
        aria-expanded={open}
        title="Boards v projekte"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
          setMenuId(null)
        }}
      >
        <LayoutTemplate className="size-3.5 opacity-80" />
        <span className="editor-boards-name">{activeBoard.name}</span>
        <span className="editor-boards-count">{boards.length}</span>
      </button>

      {open ? (
        <div
          className="editor-boards-menu"
          role="menu"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="editor-boards-head">
            <span>Boards</span>
            <button
              type="button"
              className="editor-boards-add"
              title="Nový board"
              onClick={handleAdd}
            >
              <Plus className="size-3.5" />
              Pridať
            </button>
          </div>

          <ul className="editor-boards-list">
            {boards.map((board) => {
              const active = board.id === activeBoard.id
              return (
                <li key={board.id} className={active ? "is-active" : ""}>
                  {renamingId === board.id ? (
                    <input
                      autoFocus
                      className="editor-boards-rename"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename()
                        if (e.key === "Escape") setRenamingId(null)
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        className="editor-boards-item"
                        onClick={() => focusBoard(board.id)}
                        onDoubleClick={(e) => {
                          e.preventDefault()
                          startRename(board.id, board.name)
                        }}
                      >
                        <span className="editor-boards-check" aria-hidden>
                          {active ? <Check className="size-3.5" /> : null}
                        </span>
                        <span className="editor-boards-item-name">
                          {board.name}
                        </span>
                        <span className="editor-boards-dims">
                          {Math.round(board.w)}×{Math.round(board.h)}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="editor-boards-more"
                        aria-label="Board akcie"
                        aria-expanded={menuId === board.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setMenuId((prev) =>
                            prev === board.id ? null : board.id,
                          )
                        }}
                      >
                        <MoreHorizontal className="size-3.5" />
                      </button>
                    </>
                  )}

                  {menuId === board.id && renamingId !== board.id ? (
                    <div className="editor-boards-actions" role="menu">
                      <button
                        type="button"
                        onClick={() => startRename(board.id, board.name)}
                      >
                        Premenovať
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const id = duplicateBoard(board.id)
                          setMenuId(null)
                          if (id) {
                            requestAnimationFrame(() => onFocusBoard?.())
                          }
                        }}
                      >
                        <Copy className="size-3" />
                        Duplikovať
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        disabled={boards.length <= 1}
                        onClick={() => {
                          removeBoard(board.id)
                          setMenuId(null)
                        }}
                      >
                        <Trash2 className="size-3" />
                        Odstrániť
                      </button>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
