import { describe, expect, it } from "vitest"
import {
  AVATAR_IDS,
  BOT_NAMES,
  HUMAN_AVATAR_IDS,
  randomAvatar,
} from "../avatars.js"

describe("avatars", () => {
  it("has 12 human faces and the bot placeholder", () => {
    expect(HUMAN_AVATAR_IDS).toHaveLength(12)
    expect(AVATAR_IDS).toHaveLength(13)
    expect(HUMAN_AVATAR_IDS).not.toContain("bot")
  })

  it("has 9 distinct bot names", () => {
    expect(BOT_NAMES).toHaveLength(9)
    expect(new Set(BOT_NAMES).size).toBe(9)
  })
})

describe("randomAvatar", () => {
  it("never picks a taken face while a free one remains", () => {
    const taken = HUMAN_AVATAR_IDS.slice(0, -1)
    for (let i = 0; i < 20; i++) {
      expect(randomAvatar(taken)).toBe(HUMAN_AVATAR_IDS.at(-1))
    }
  })

  it("is spread over the free faces", () => {
    const picks = new Set(
      Array.from({ length: 12 }, (_, i) =>
        randomAvatar([], () => i / HUMAN_AVATAR_IDS.length),
      ),
    )
    expect(picks.size).toBe(HUMAN_AVATAR_IDS.length)
  })

  it("still returns a face once they are all taken", () => {
    expect(HUMAN_AVATAR_IDS).toContain(randomAvatar(HUMAN_AVATAR_IDS))
  })

  it("never returns the bot placeholder", () => {
    for (let i = 0; i < 50; i++) expect(randomAvatar()).not.toBe("bot")
  })
})
