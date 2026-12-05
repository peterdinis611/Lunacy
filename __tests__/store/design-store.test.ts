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
})
