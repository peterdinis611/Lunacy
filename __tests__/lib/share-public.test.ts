import { describe, expect, it } from "vitest"
import {
  publicShareLinks,
  publicShareShapes,
  visibleShareIds,
} from "@convex/sharePublic"

describe("public share payload", () => {
  const shapes = [
    { id: "board", type: "frame", visible: true },
    { id: "hero", type: "rect" },
    { id: "secret", type: "text", visible: false, text: "internal" },
    { id: "nested", type: "rect", parentId: "secret" },
    { id: "mask", type: "rect", visible: false, isMask: true },
    { id: "photo", type: "image", maskId: "mask" },
  ]

  it("drops hidden layers and children of hidden parents", () => {
    const visible = publicShareShapes(shapes).map((shape) => (shape as { id: string }).id)
    expect(visible).toEqual(["board", "hero", "mask", "photo"])
  })

  it("keeps prototype links only between visible shapes", () => {
    const ids = visibleShareIds(shapes)
    expect(
      publicShareLinks(
        [
          { id: "a", fromShapeId: "hero", toShapeId: "board" },
          { id: "b", fromShapeId: "secret", toShapeId: "board" },
        ],
        ids,
      ),
    ).toEqual([{ id: "a", fromShapeId: "hero", toShapeId: "board" }])
  })
})
