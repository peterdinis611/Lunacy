import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"
import { prepareCollabFlush } from "@/lib/collab-flush"

describe("prepareCollabFlush", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          ok: true,
          ops: [
            {
              type: "upsert",
              shapeId: "a",
              patch: { x: 9 },
              clock: 2,
              actor: "u1",
            },
          ],
          mergedOps: [
            {
              type: "upsert",
              shapeId: "a",
              patch: { x: 9 },
              clock: 2,
              actor: "u1",
            },
          ],
          shapes: [{ id: "a", x: 9 }],
          clock: 2,
          shouldSnapshot: true,
          engine: "go",
        }),
      })),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("returns empty ops when shapes match", async () => {
    const shapes = [{ id: "a", x: 1 }]
    const res = await prepareCollabFlush({
      baseShapes: shapes,
      localShapes: shapes,
      actor: "u1",
      clock: 0,
      opsSinceSnapshot: 0,
      lastOpAt: 0,
    })
    expect(res.ops).toEqual([])
    expect(res.engine).toBe("local")
    expect(fetch).not.toHaveBeenCalled()
  })

  it("calls Go compact when shapes differ", async () => {
    const res = await prepareCollabFlush({
      baseShapes: [{ id: "a", x: 1 }],
      localShapes: [{ id: "a", x: 9 }],
      actor: "u1",
      clock: 0,
      opsSinceSnapshot: 49,
      lastOpAt: Date.now(),
    })
    expect(res.engine).toBe("go")
    expect(res.ops).toHaveLength(1)
    expect(res.shouldSnapshot).toBe(true)
    expect(res.clock).toBe(2)
    expect(fetch).toHaveBeenCalled()
  })
})
