import { describe, expect, it } from "vitest"
import { COLLAB, panToWorld, shouldSnapshot } from "@/lib/collab"

describe("collab policy", () => {
  it("locks product decisions", () => {
    expect(COLLAB.syncGranularity).toBe("shape")
    expect(COLLAB.lockMode).toBe("soft")
    expect(COLLAB.textEditLock).toBe(true)
    expect(COLLAB.maxEditors).toBe(10)
    expect(COLLAB.snapshotEveryOps).toBe(50)
    expect(COLLAB.snapshotIdleMs).toBe(10_000)
  })

  it("snapshots every 50 ops", () => {
    expect(
      shouldSnapshot({ opsSinceSnapshot: 49, idleMs: 0 }),
    ).toBe(false)
    expect(
      shouldSnapshot({ opsSinceSnapshot: 50, idleMs: 0 }),
    ).toBe(true)
  })

  it("snapshots after 10s idle", () => {
    expect(
      shouldSnapshot({ opsSinceSnapshot: 1, idleMs: 9_999 }),
    ).toBe(false)
    expect(
      shouldSnapshot({ opsSinceSnapshot: 1, idleMs: 10_000 }),
    ).toBe(true)
  })

  it("centers the camera on a world point", () => {
    expect(
      panToWorld({
        x: 100,
        y: 50,
        zoom: 1,
        viewportW: 800,
        viewportH: 600,
      }),
    ).toEqual({ panX: 300, panY: 250 })
  })
})
