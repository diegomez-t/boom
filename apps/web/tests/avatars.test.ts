import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { AVATAR_IDS } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { AVATARS, avatarHue } from "../lib/avatars"

describe("avatars", () => {
  it("AVATARS covers every AVATAR_ID exactly once", () => {
    expect(AVATARS.map((a) => a.id).sort()).toEqual([...AVATAR_IDS].sort())
  })

  const drawn = AVATARS.filter((a) => a.id !== "bot")
  const dir = join(__dirname, "..", "public", "avatars")

  it("every human avatar has a file, the bot has none", () => {
    expect(AVATARS.find((a) => a.id === "bot")?.file).toBeNull()
    for (const avatar of drawn) {
      expect(avatar.file).toBe(`${avatar.id}.svg`)
      expect(existsSync(join(dir, avatar.file as string))).toBe(true)
    }
  })

  it("every SVG keeps its licence and attribution in <metadata>", () => {
    for (const avatar of drawn) {
      const svg = readFileSync(join(dir, avatar.file as string), "utf8")
      const metadata = svg.match(/<metadata[\s\S]*<\/metadata>/)?.[0] ?? ""
      expect(metadata).toContain("Zoish")
      expect(metadata).toContain("creativecommons.org/publicdomain/zero/1.0")
    }
  })

  it("the 12 faces are all different", () => {
    const contents = drawn.map((a) =>
      readFileSync(join(dir, a.file as string), "utf8"),
    )
    expect(new Set(contents).size).toBe(12)
  })

  it("names each face in every language", () => {
    expect(AVATARS.find((a) => a.id === "face-07")?.name).toEqual({
      fr: "Visage 7",
      en: "Face 7",
      es: "Cara 7",
      it: "Volto 7",
    })
    expect(AVATARS.find((a) => a.id === "bot")?.name.it).toBe("Bot")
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
