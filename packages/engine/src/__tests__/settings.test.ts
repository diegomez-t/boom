import { describe, expect, it } from "vitest"
import { Settings } from "../Settings.js"

describe("Settings", () => {
  it("has the documented defaults", () => {
    expect(new Settings().toJson()).toEqual({
      visibility: "private",
      turnDuration: 30,
      maxPlayers: 6,
      showReserveCount: true,
      deckMode: "classic",
    })
  })

  it("updates the Réserve count and the deck mode", () => {
    const s = new Settings()
    s.update({ showReserveCount: false, deckMode: "expeditive" })
    expect(s.toJson()).toMatchObject({
      showReserveCount: false,
      deckMode: "expeditive",
    })
  })

  it("fills settings missing from an older state with defaults", () => {
    const old = {
      visibility: "private",
      turnDuration: 15,
      maxPlayers: 4,
    } as const
    expect(Settings.fromState(old).toJson()).toMatchObject({
      showReserveCount: true,
      deckMode: "classic",
    })
  })

  it("clamps maxPlayers to 2-10", () => {
    const s = new Settings()
    s.update({ maxPlayers: 12 })
    expect(s.toJson().maxPlayers).toBe(10)
    s.update({ maxPlayers: 1 })
    expect(s.toJson().maxPlayers).toBe(2)
  })

  it("forces a turn timer in public games", () => {
    const s = new Settings()
    s.update({ visibility: "public", turnDuration: 0 })
    expect(s.toJson().turnDuration).toBe(30)
  })

  it("allows no timer in private games", () => {
    const s = new Settings()
    s.update({ turnDuration: 0 })
    expect(s.toJson().turnDuration).toBe(0)
  })

  it("restores from state", () => {
    const state = {
      visibility: "public",
      turnDuration: 15,
      maxPlayers: 4,
      showReserveCount: false,
      deckMode: "expeditive",
    } as const
    expect(Settings.fromState(state).toJson()).toEqual(state)
  })
})
