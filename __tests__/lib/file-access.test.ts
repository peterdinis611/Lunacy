import { describe, expect, it } from "vitest"
import { canEdit, canView } from "@/lib/access-rules"
import { makeShareToken } from "@/lib/share-token"
import { applyOps, compactOps, diffToOps, mergeOpLogs } from "@/lib/crdt/shape-ops"
import { cullShapes, cameraWorldRect, buildSceneGraph } from "@/lib/scene-graph"
import { ensurePages, nestShapeUnder, shapesOnPage } from "@/lib/pages"
import type { Shape } from "@/lib/types"

describe("fileAccess helpers", () => {
  it("canEdit only for owner/editor", () => {
    expect(canEdit("owner")).toBe(true)
    expect(canEdit("editor")).toBe(true)
    expect(canEdit("viewer")).toBe(false)
    expect(canEdit(null)).toBe(false)
  })

  it("canView for any non-null role", () => {
    expect(canView("viewer")).toBe(true)
    expect(canView(null)).toBe(false)
  })
})

describe("share token", () => {
  it("makeShareToken is long and URL-safe", () => {
    const a = makeShareToken()
    const b = makeShareToken()
    expect(a.length).toBeGreaterThanOrEqual(24)
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(a).not.toBe(b)
  })
})

describe("scene-graph culling", () => {
  const shapes: Shape[] = [
    {
      id: "in",
      type: "rect",
      name: "In",
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      fill: "#fff",
      stroke: "transparent",
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
    },
    {
      id: "out",
      type: "rect",
      name: "Out",
      x: 5000,
      y: 5000,
      w: 100,
      h: 100,
      fill: "#fff",
      stroke: "transparent",
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
    },
  ]

  it("culls shapes outside the viewport", () => {
    const visible = cullShapes(shapes, { x: -10, y: -10, w: 200, h: 200 })
    expect(visible.map((s) => s.id)).toEqual(["in"])
  })

  it("keeps forced ids even when offscreen", () => {
    const visible = cullShapes(shapes, { x: 0, y: 0, w: 50, h: 50 }, {
      keepIds: ["out"],
    })
    expect(visible.map((s) => s.id).sort()).toEqual(["in", "out"])
  })

  it("cameraWorldRect converts pan/zoom", () => {
    const r = cameraWorldRect(100, 50, 2, 400, 300)
    expect(r).toEqual({ x: -50, y: -25, w: 200, h: 150 })
  })

  it("buildSceneGraph nests by parentId", () => {
    const nested: Shape[] = [
      { ...shapes[0]!, id: "parent", type: "frame" },
      { ...shapes[0]!, id: "child", parentId: "parent", x: 10, y: 10 },
    ]
    const graph = buildSceneGraph(nested)
    expect(graph).toHaveLength(1)
    expect(graph[0]!.children).toHaveLength(1)
    expect(graph[0]!.children[0]!.shape.id).toBe("child")
  })
})

describe("pages model", () => {
  it("ensurePages migrates frames to pages", () => {
    const file = ensurePages({
      id: "f",
      name: "F",
      updatedAt: 1,
      shapes: [
        {
          id: "b1",
          type: "frame",
          name: "Board A",
          x: 0,
          y: 0,
          w: 100,
          h: 100,
          fill: "#fff",
          stroke: "#000",
          strokeWidth: 1,
          radius: 0,
          opacity: 1,
        },
        {
          id: "b2",
          type: "frame",
          name: "Board B",
          x: 200,
          y: 0,
          w: 100,
          h: 100,
          fill: "#eee",
          stroke: "#000",
          strokeWidth: 1,
          radius: 0,
          opacity: 1,
        },
      ],
      activeBoardId: "b2",
    })
    expect(file.pages).toHaveLength(2)
    expect(file.activePageId).toBeTruthy()
    expect(shapesOnPage(file).every((s) => s.pageId === file.activePageId)).toBe(
      true,
    )
  })

  it("nestShapeUnder sets parent and local coords", () => {
    const shapes: Shape[] = [
      {
        id: "p",
        type: "frame",
        name: "P",
        x: 100,
        y: 50,
        w: 200,
        h: 200,
        fill: "#fff",
        stroke: "#000",
        strokeWidth: 1,
        radius: 0,
        opacity: 1,
      },
      {
        id: "c",
        type: "rect",
        name: "C",
        x: 140,
        y: 80,
        w: 20,
        h: 20,
        fill: "#f00",
        stroke: "transparent",
        strokeWidth: 0,
        radius: 0,
        opacity: 1,
      },
    ]
    const next = nestShapeUnder(shapes, "c", "p")
    const child = next.find((s) => s.id === "c")!
    expect(child.parentId).toBe("p")
    expect(child.x).toBe(40)
    expect(child.y).toBe(30)
  })
})

describe("CRDT shape-ops", () => {
  it("diff + apply merges concurrent upserts by clock", () => {
    const base = [{ id: "a", fill: "#000" }]
    const local = [{ id: "a", fill: "#111" }, { id: "b", fill: "#222" }]
    const ops = diffToOps(base, local, "alice", 0)
    expect(ops.some((o) => o.type === "upsert" && o.shapeId === "b")).toBe(true)
    const remote = [{ id: "a", fill: "#000" }, { id: "c", fill: "#333" }]
    const merged = applyOps(remote, ops)
    expect(merged.find((s) => s.id === "a")?.fill).toBe("#111")
    expect(merged.find((s) => s.id === "b")).toBeTruthy()
    expect(merged.find((s) => s.id === "c")).toBeTruthy()
  })

  it("compactOps keeps highest clock per key", () => {
    const ops = compactOps([
      { type: "upsert", shapeId: "a", patch: { x: 1 }, clock: 1, actor: "a" },
      { type: "upsert", shapeId: "a", patch: { x: 2 }, clock: 3, actor: "b" },
      { type: "upsert", shapeId: "a", patch: { x: 9 }, clock: 2, actor: "a" },
    ])
    expect(ops).toHaveLength(1)
    expect(ops[0]?.type).toBe("upsert")
    if (ops[0]?.type === "upsert") {
      expect(ops[0].patch).toEqual({ x: 2 })
    }
  })

  it("mergeOpLogs unions actors", () => {
    const merged = mergeOpLogs(
      [{ type: "delete", shapeId: "z", clock: 1, actor: "a" }],
      [{ type: "upsert", shapeId: "y", patch: {}, clock: 2, actor: "b" }],
    )
    expect(merged).toHaveLength(2)
  })
})
