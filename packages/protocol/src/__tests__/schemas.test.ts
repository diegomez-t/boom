import { describe, expect, it } from "vitest"
import {
  actionPayloadSchema,
  actionSchema,
  botRemoveSchema,
  CODE_ALPHABET,
  helloSchema,
  joinSchema,
  settingsPayloadSchema,
  settingsSchema,
} from "../schemas.js"

describe("helloSchema", () => {
  it("rejects empty (after trim) and 21-char names", () => {
    expect(
      helloSchema.safeParse({ name: "  ", avatar: "face-01" }).success,
    ).toBe(false)
    expect(
      helloSchema.safeParse({ name: "a".repeat(21), avatar: "face-01" })
        .success,
    ).toBe(false)
  })

  it("trims names", () => {
    expect(helloSchema.parse({ name: " Ana ", avatar: "face-01" }).name).toBe(
      "Ana",
    )
  })

  it("accepts only human avatars", () => {
    expect(helloSchema.safeParse({ name: "Ana", avatar: "bot" }).success).toBe(
      false,
    )
    expect(
      helloSchema.safeParse({ name: "Ana", avatar: "face-12" }).success,
    ).toBe(true)
  })
})

describe("joinSchema", () => {
  it("uppercases and rejects codes outside the alphabet", () => {
    expect(joinSchema.parse({ code: "abc234" }).code).toBe("ABC234")
    for (const bad of ["ABCDE1", "ABC0DE", "ABCODE", "ABCIDE", "ABC23"]) {
      expect(joinSchema.safeParse({ code: bad }).success).toBe(false)
    }
  })

  it("accepts every letter of CODE_ALPHABET, which leaves out look-alikes", () => {
    expect(CODE_ALPHABET).toBe("ABCDEFGHJKLMNPQRSTUVWXYZ23456789")
    for (const char of CODE_ALPHABET) {
      expect(joinSchema.safeParse({ code: char.repeat(6) }).success).toBe(true)
    }
  })
})

describe("settingsSchema", () => {
  it("rejects out-of-range values", () => {
    expect(settingsSchema.safeParse({ maxPlayers: 11 }).success).toBe(false)
    expect(settingsSchema.safeParse({ maxPlayers: 1 }).success).toBe(false)
    expect(settingsSchema.safeParse({ turnDuration: 45 }).success).toBe(false)
  })

  it("accepts an empty object and valid values", () => {
    expect(settingsSchema.safeParse({}).success).toBe(true)
    expect(
      settingsSchema.safeParse({
        turnDuration: 0,
        maxPlayers: 10,
        visibility: "public",
      }).success,
    ).toBe(true)
  })
})

describe("actionSchema", () => {
  it("accepts every action shape", () => {
    for (const a of [
      { type: "play", cardIds: ["a"] },
      {
        type: "play",
        cardIds: ["a", "b", "c"],
        targetId: "p",
        named: "tribut",
      },
      { type: "draw" },
      { type: "counter", cardId: "a" },
      { type: "pass" },
      { type: "give", cardId: "a" },
      { type: "place", position: 0 },
      { type: "reorder", order: ["a", "b", "c"] },
    ]) {
      expect(actionSchema.safeParse(a).success).toBe(true)
    }
  })

  it("rejects invalid actions", () => {
    for (const a of [
      { type: "play", cardIds: [] },
      { type: "play", cardIds: ["a", "b", "c", "d"] },
      { type: "play", cardIds: [""] },
      { type: "play", cardIds: ["a"], named: "mega-petard" },
      { type: "play", cardIds: ["a"], targetId: "" },
      { type: "place", position: -1 },
      { type: "place", position: 1.5 },
      { type: "reorder", order: [] },
      { type: "reorder", order: ["a", "b", "c", "d"] },
      { type: "fly" },
    ]) {
      expect(actionSchema.safeParse(a).success).toBe(false)
    }
  })
})

describe("payload schemas", () => {
  it("wrap settings, action and bot id under their key", () => {
    expect(
      settingsPayloadSchema.safeParse({ settings: { maxPlayers: 4 } }).success,
    ).toBe(true)
    expect(settingsPayloadSchema.safeParse({ maxPlayers: 4 }).success).toBe(
      false,
    )
    expect(
      actionPayloadSchema.safeParse({ action: { type: "draw" } }).success,
    ).toBe(true)
    expect(actionPayloadSchema.safeParse({ type: "draw" }).success).toBe(false)
    expect(botRemoveSchema.safeParse({ botId: "b1" }).success).toBe(true)
    expect(botRemoveSchema.safeParse({ botId: "" }).success).toBe(false)
  })
})
