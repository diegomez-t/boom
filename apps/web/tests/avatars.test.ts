import { AVATAR_IDS } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { AVATARS, avatarHue } from "../lib/avatars"

describe("avatars", () => {
  it("AVATARS covers every AVATAR_ID exactly once", () => {
    expect(AVATARS.map((a) => a.id).sort()).toEqual([...AVATAR_IDS].sort())
  })

  it("has no drawn face yet", () => {
    expect(AVATARS.every((a) => a.file === null)).toBe(true)
  })

  it("avatarHue is stable and within 0..11", () => {
    for (const seed of ["", "Ada", "Zoé", "face-01", "x".repeat(200)]) {
      const hue = avatarHue(seed)
      expect(hue).toBe(avatarHue(seed))
      expect(Number.isInteger(hue)).toBe(true)
      expect(hue).toBeGreaterThanOrEqual(0)
      expect(hue).toBeLessThanOrEqual(11)
    }
  })
})
