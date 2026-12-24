import { beforeEach, describe, expect, it } from "vitest"
import { useDesignStore } from "@/store/design-store"
import { createDefaultBoardShapes } from "@/lib/default-board"

function hydrateFreshBoard() {
  useDesignStore.getState().hydrateFile({
    id: "file-test",
    name: "Test",
    updatedAt: Date.now(),
    shapes: createDefaultBoardShapes(),
  })
}

describe("useDesignStore", () => {
  beforeEach(() => {
    useDesignStore.getState().clearActiveFile()
    hydrateFreshBoard()
  })

  it("hydrates an active file and board", () => {
    const state = useDesignStore.getState()
    expect(state.activeFileId).toBe("file-test")
    expect(state.activeFile()?.name).toBe("Test")
    expect(state.activeBoard()?.type).toBe("frame")
    expect(state.activeBoard()?.fill).toBe("#ffffff")
  })

  it("adds a shape and selects it", () => {
    const id = useDesignStore.getState().addShape({
      type: "rect",
      name: "Panel",
      fill: "#ff3270",
    })
    const state = useDesignStore.getState()
    expect(state.selectedId).toBe(id)
    expect(state.selectedShape()?.name).toBe("Panel")
    expect(state.activeFile()?.shapes).toHaveLength(2)
  })

  it("clamps zoom", () => {
    const store = useDesignStore.getState()
    store.setZoom(9)
    expect(useDesignStore.getState().zoom).toBe(2.5)
    store.setZoom(0.01)
    expect(useDesignStore.getState().zoom).toBe(0.25)
  })

  it("updates board background and clears gradient when solid", () => {
    const store = useDesignStore.getState()
    store.setBoardBackground(
      "#1a1025",
      "linear-gradient(135deg, #2b1038 0%, #141224 100%)",
    )
    expect(store.activeBoard()?.fill).toBe("#1a1025")
    expect(store.activeBoard()?.gradient).toContain("linear-gradient")

    store.setBoardBackground("#ffffff")
    expect(useDesignStore.getState().activeBoard()?.fill).toBe("#ffffff")
    expect(useDesignStore.getState().activeBoard()?.gradient).toBeUndefined()
  })

  it("supports undo after adding a shape", () => {
    const before = useDesignStore.getState().activeFile()!.shapes.length
    useDesignStore.getState().addShape({ type: "ellipse" })
    expect(useDesignStore.getState().activeFile()!.shapes.length).toBe(
      before + 1,
    )
    useDesignStore.getState().undo()
    expect(useDesignStore.getState().activeFile()!.shapes.length).toBe(before)
  })

  it("selectAll ignores the frame", () => {
    useDesignStore.getState().addShape({ type: "rect" })
    useDesignStore.getState().addShape({ type: "ellipse" })
    useDesignStore.getState().selectAll()
    const { selectedIds, activeFile } = useDesignStore.getState()
    expect(selectedIds).toHaveLength(2)
    expect(
      selectedIds.every(
        (id) => activeFile()!.shapes.find((s) => s.id === id)?.type !== "frame",
      ),
    ).toBe(true)
  })

  it("renames the active file", () => {
    useDesignStore.getState().renameFile("file-test", "Poster")
    expect(useDesignStore.getState().activeFile()?.name).toBe("Poster")
  })

  it("toggles multi-select and nudges all selected", () => {
    const a = useDesignStore.getState().addShape({ type: "rect", x: 100, y: 100 })
    const b = useDesignStore.getState().addShape({ type: "ellipse", x: 200, y: 200 })
    useDesignStore.getState().select(a)
    useDesignStore.getState().toggleSelect(b)
    expect(useDesignStore.getState().selectedIds.sort()).toEqual([a, b].sort())

    useDesignStore.getState().nudgeSelected(10, -5)
    const file = useDesignStore.getState().activeFile()!
    expect(file.shapes.find((s) => s.id === a)).toMatchObject({ x: 110, y: 95 })
    expect(file.shapes.find((s) => s.id === b)).toMatchObject({ x: 210, y: 195 })
  })

  it("removes all selected shapes", () => {
    const a = useDesignStore.getState().addShape({ type: "rect" })
    const b = useDesignStore.getState().addShape({ type: "ellipse" })
    useDesignStore.getState().selectMany([a, b])
    useDesignStore.getState().removeSelected()
    expect(useDesignStore.getState().activeFile()!.shapes).toHaveLength(1)
    expect(useDesignStore.getState().selectedIds).toEqual([])
  })

  it("upserts tokens and replaces fills across file", () => {
    useDesignStore.getState().upsertDesignToken({
      name: "accent",
      kind: "color",
      value: "#ff3270",
    })
    expect(useDesignStore.getState().activeFile()?.tokens).toHaveLength(1)
    const id = useDesignStore.getState().addShape({ type: "rect", fill: "#111111" })
    const n = useDesignStore.getState().replaceInFile({
      scope: "fill",
      find: "#111111",
      replace: "#222222",
    })
    expect(n).toBe(1)
    expect(useDesignStore.getState().activeFile()!.shapes.find((s) => s.id === id)?.fill).toBe(
      "#222222",
    )
  })

  it("supports multiple boards in one file", () => {
    const store = useDesignStore.getState()
    const first = store.activeBoard()!
    expect(store.listBoards()).toHaveLength(1)

    const secondId = store.addBoard({ name: "Mobile", w: 390, h: 844 })
    expect(secondId).toBeTruthy()
    expect(useDesignStore.getState().listBoards()).toHaveLength(2)
    expect(useDesignStore.getState().activeBoard()?.id).toBe(secondId)
    expect(useDesignStore.getState().activeFile()?.activeBoardId).toBe(secondId)

    useDesignStore.getState().setActiveBoard(first.id)
    expect(useDesignStore.getState().activeBoard()?.id).toBe(first.id)

    useDesignStore.getState().renameBoard(secondId!, "Phone")
    expect(
      useDesignStore.getState().listBoards().find((b) => b.id === secondId)?.name,
    ).toBe("Phone")

    const dupId = useDesignStore.getState().duplicateBoard(first.id)
    expect(dupId).toBeTruthy()
    expect(useDesignStore.getState().listBoards().length).toBeGreaterThanOrEqual(3)
    expect(useDesignStore.getState().activeBoard()?.id).toBe(dupId)

    useDesignStore.getState().removeBoard(dupId!)
    expect(
      useDesignStore.getState().listBoards().some((b) => b.id === dupId),
    ).toBe(false)
    expect(useDesignStore.getState().listBoards().length).toBeGreaterThanOrEqual(2)

    // Cannot remove the last remaining board after deleting down to one
    const remaining = useDesignStore.getState().listBoards()
    for (const board of remaining.slice(1)) {
      useDesignStore.getState().removeBoard(board.id)
    }
    expect(useDesignStore.getState().listBoards()).toHaveLength(1)
    useDesignStore.getState().removeBoard(useDesignStore.getState().listBoards()[0]!.id)
    expect(useDesignStore.getState().listBoards()).toHaveLength(1)
  })

  it("routes bare frame addShape into addBoard", () => {
    const before = useDesignStore.getState().listBoards().length
    const id = useDesignStore.getState().addShape({ type: "frame", name: "Extra" })
    expect(id).toBeTruthy()
    expect(useDesignStore.getState().listBoards()).toHaveLength(before + 1)
    expect(useDesignStore.getState().activeBoard()?.id).toBe(id)
    expect(useDesignStore.getState().activeBoard()?.name).toBe("Extra")
  })

  it("creates a component and propagates master edits", () => {
    const id = useDesignStore.getState().addShape({
      type: "rect",
      fill: "#111111",
      x: 40,
      y: 40,
    })
    useDesignStore.getState().select(id)
    const componentId = useDesignStore.getState().createComponentFromSelection()
    expect(componentId).toBeTruthy()
    const file = useDesignStore.getState().activeFile()!
    const master = file.shapes.find((s) => s.id === id)!
    const instance = file.shapes.find((s) => s.instanceOf === componentId)!
    expect(master.componentId).toBe(componentId)
    expect(instance).toBeTruthy()

    useDesignStore.getState().updateShape(id, { fill: "#ff0000" }, true)
    const after = useDesignStore.getState().activeFile()!
    expect(after.shapes.find((s) => s.id === instance.id)?.fill).toBe("#ff0000")

    useDesignStore.getState().detachInstance(instance.id)
    expect(
      useDesignStore.getState().activeFile()!.shapes.find((s) => s.id === instance.id)
        ?.instanceOf,
    ).toBeUndefined()
  })

  it("aligns a multi-selection to the selection bounds", () => {
    const a = useDesignStore.getState().addShape({ type: "rect", x: 40, y: 40, w: 40, h: 20 })
    const b = useDesignStore.getState().addShape({ type: "rect", x: 120, y: 80, w: 20, h: 20 })
    useDesignStore.getState().selectMany([a, b])
    useDesignStore.getState().alignSelected("left")
    const file = useDesignStore.getState().activeFile()!
    expect(file.shapes.find((s) => s.id === a)?.x).toBe(40)
    expect(file.shapes.find((s) => s.id === b)?.x).toBe(40)
  })

  it("creates a boolean path from two selected shapes", () => {
    const a = useDesignStore.getState().addShape({ type: "rect", x: 20, y: 20, w: 40, h: 40 })
    const b = useDesignStore.getState().addShape({ type: "rect", x: 40, y: 40, w: 40, h: 40 })
    useDesignStore.getState().selectMany([a, b])
    const id = useDesignStore.getState().booleanOperate("union")
    expect(id).toBeTruthy()
    const file = useDesignStore.getState().activeFile()!
    expect(file.shapes.some((s) => s.id === a || s.id === b)).toBe(false)
    expect(file.shapes.find((s) => s.id === id)?.type).toBe("path")
  })

  it("adds prototype links once per source, target, and trigger", () => {
    const a = useDesignStore.getState().addShape({ type: "rect" })
    const b = useDesignStore.getState().addShape({ type: "ellipse" })
    const first = useDesignStore.getState().addPrototypeLink(a, b)
    const again = useDesignStore.getState().addPrototypeLink(a, b)
    expect(first).toBeTruthy()
    expect(again).toBe(first)
    expect(useDesignStore.getState().activeFile()?.prototypeLinks).toHaveLength(1)
    expect(useDesignStore.getState().addPrototypeLink(a, a)).toBe("")
  })
})
