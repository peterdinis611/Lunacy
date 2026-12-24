import { describe, expect, it } from "vitest"
import {
  MAX_FOLDERS_PER_USER,
  MAX_NAME,
  MAX_ORGS_PER_USER,
  clip,
} from "@convex/limits"

describe("workspace create caps", () => {
  it("clips team names and exposes folder/org ceilings", () => {
    expect(clip("n".repeat(120), MAX_NAME)).toHaveLength(MAX_NAME)
    expect(MAX_ORGS_PER_USER).toBeGreaterThan(0)
    expect(MAX_FOLDERS_PER_USER).toBeGreaterThan(MAX_ORGS_PER_USER)
  })
})
