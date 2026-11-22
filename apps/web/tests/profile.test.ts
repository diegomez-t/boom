import { HUMAN_AVATAR_IDS } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { loadProfile, saveProfile } from "../lib/profile"

function fakeStorage(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  }
}

describe("profile", () => {
  it("loadProfile gives a random face to a profile whose avatar is gone", () => {
    const s = fakeStorage()
    for (const avatar of ["fox", "dragon", "bot", undefined]) {
      s.setItem("boom:profile", JSON.stringify({ name: "Ada", avatar }))
      const profile = loadProfile(s)
      expect(profile?.name).toBe("Ada")
      expect(HUMAN_AVATAR_IDS).toContain(profile?.avatar)
      // The drawn face is saved: it is the same on the next load.
      expect(loadProfile(s)).toEqual(profile)
      expect(JSON.parse(s.getItem("boom:profile") ?? "")).toEqual(profile)
    }
  })

  it("loadProfile draws faces at random", () => {
    const s = fakeStorage()
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      s.setItem("boom:profile", JSON.stringify({ name: "Ada", avatar: "fox" }))
      seen.add(loadProfile(s)?.avatar ?? "")
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it("loadProfile rejects empty names", () => {
    const s = fakeStorage()
    s.setItem("boom:profile", JSON.stringify({ name: "  ", avatar: "face-01" }))
    expect(loadProfile(s)).toBeNull()
    s.setItem("boom:profile", "null")
    expect(loadProfile(s)).toBeNull()
  })

  it("loadProfile returns null when nothing is stored", () => {
    expect(loadProfile(fakeStorage())).toBeNull()
  })

  it("saveProfile then loadProfile round-trips", () => {
    const s = fakeStorage()
    saveProfile({ name: "Ada", avatar: "face-02" }, s)
    expect(loadProfile(s)).toEqual({ name: "Ada", avatar: "face-02" })
  })
})
