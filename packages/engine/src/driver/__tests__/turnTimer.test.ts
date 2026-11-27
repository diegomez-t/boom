import { describe, expect, it } from "vitest"
import { GAME_STATUS } from "../../constants.js"
import { rigDriver } from "./rigDriver.js"

const quietReserve = ["planque", "planque", "planque", "planque"] as const

// Each p1 action as [type, at].
const p1Moves = (t: ReturnType<typeof rigDriver>) =>
  t.by("p1").map((a) => [a.action.type, a.at])

describe("GameDriver turn timer", () => {
  it("starts a 30 s timer for each turn", () => {
    const t = rigDriver({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    expect(t.driver.turnEndsAt).toBe(30_000)
    t.fake.advance(5000)
    t.driver.schedule()
    expect(t.driver.turnEndsAt).toBe(30_000)
    t.host.act("p1", { type: "draw" })
    expect(t.game.currentPlayerId).toBe("p2")
    expect(t.driver.turnEndsAt).toBe(35_000)
    expect(t.fake.pending()).toBe(1)
  })

  it("the bot plays for a human whose timer ran out", () => {
    const t = rigDriver({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
      turnDuration: 15,
      bots: ["p2"],
    })
    t.fake.advance(15_899)
    expect(t.acts).toEqual([])
    t.fake.advance(1)
    expect(p1Moves(t)).toEqual([["draw", 15_900]])
    // p2, a bot, draws after its own delay: p1's next turn starts.
    t.fake.advance(900)
    expect(t.game.currentPlayerId).toBe("p1")
    expect(t.driver.turnEndsAt).toBe(16_800 + 15_000)
    t.fake.advance(14_999)
    expect(p1Moves(t)).toEqual([["draw", 15_900]])
  })

  it("pauses during a counter window and resumes with the time left", () => {
    const t = rigDriver({
      players: 2,
      hands: {
        p1: ["grand-chambard", "boulon-rouille"],
        p2: ["boulon-rouille"],
      },
      reserve: [...quietReserve],
    })
    t.fake.advance(10_000)
    t.host.act("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(t.game.pending?.type).toBe("counter-window")
    expect(t.driver.turnEndsAt).toBeNull()
    // Repeated schedule() calls during the pause must not drift.
    t.fake.advance(1000)
    t.driver.schedule()
    t.fake.advance(3999)
    t.driver.schedule()
    expect(t.driver.turnEndsAt).toBeNull()
    t.fake.advance(1)
    expect(t.game.pending).toBeNull()
    expect(t.driver.turnEndsAt).toBe(t.clock.now + 20_000)
    t.driver.schedule()
    expect(t.driver.turnEndsAt).toBe(35_000)
    // The resumed timer runs out at 35 s: the bot plays for p1.
    t.fake.advance(20_899)
    expect(p1Moves(t)).toEqual([["play", 10_000]])
    t.fake.advance(1)
    expect(p1Moves(t)).toEqual([
      ["play", 10_000],
      ["draw", 35_900],
    ])
  })

  it("pauses during a tribute and a defuse", () => {
    const tribute = rigDriver({
      players: 2,
      hands: { p1: ["tribut"], p2: ["bobine-de-fil", "boulon-rouille"] },
      reserve: [...quietReserve],
    })
    tribute.fake.advance(5000)
    tribute.host.act("p1", {
      type: "play",
      cardIds: ["tribut-1"],
      targetId: "p2",
    })
    tribute.host.act("p2", { type: "pass" })
    expect(tribute.game.pending?.type).toBe("tribute")
    expect(tribute.driver.turnEndsAt).toBeNull()
    tribute.fake.advance(3000)
    tribute.driver.schedule()
    expect(tribute.driver.turnEndsAt).toBeNull()
    tribute.host.act("p2", { type: "give", cardId: "bobine-de-fil-1" })
    expect(tribute.game.pending).toBeNull()
    expect(tribute.game.currentPlayerId).toBe("p1")
    expect(tribute.driver.turnEndsAt).toBe(8000 + 25_000)

    const defuse = rigDriver({
      players: 2,
      hands: { p1: ["coupe-meche"], p2: ["boulon-rouille"] },
      reserve: ["mega-petard", ...quietReserve],
    })
    defuse.fake.advance(4000)
    defuse.host.act("p1", { type: "draw" })
    expect(defuse.game.pending?.type).toBe("defuse")
    expect(defuse.driver.turnEndsAt).toBeNull()
    // Past the turn's 30 s: still the engine's deadline (34 s), no bot.
    defuse.fake.advance(29_999)
    expect(defuse.game.pending?.type).toBe("defuse")
    expect(p1Moves(defuse)).toEqual([["draw", 4000]])
    defuse.fake.advance(1)
    expect(defuse.expires()).toBe(1)
    expect(defuse.game.currentPlayerId).toBe("p2")
    expect(defuse.driver.turnEndsAt).toBe(34_000 + 30_000)
  })

  it("keeps running during a main-habile reorder and a bot reorders on expiry", () => {
    const t = rigDriver({
      players: 2,
      hands: { p1: ["main-habile", "boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    t.fake.advance(5000)
    t.host.act("p1", { type: "play", cardIds: ["main-habile-1"] })
    expect(t.driver.turnEndsAt).toBeNull()
    t.fake.advance(5000)
    expect(t.game.pending?.type).toBe("reorder")
    expect(t.driver.turnEndsAt).toBe(10_000 + 25_000)
    t.fake.advance(1000)
    t.driver.schedule()
    expect(t.driver.turnEndsAt).toBe(35_000)
    t.fake.advance(24_899)
    expect(p1Moves(t)).toEqual([["play", 5000]])
    // Expired at 35 s: the bot reorders, then ends the turn for p1.
    t.fake.advance(1)
    expect(p1Moves(t)).toEqual([
      ["play", 5000],
      ["reorder", 35_900],
    ])
    t.fake.advance(900)
    expect(p1Moves(t)).toEqual([
      ["play", 5000],
      ["reorder", 35_900],
      ["draw", 36_800],
    ])
    expect(t.game.currentPlayerId).toBe("p2")
    expect(t.driver.turnEndsAt).toBe(36_800 + 30_000)
  })

  it("no timer when turnDuration is 0", () => {
    const t = rigDriver({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
      turnDuration: 0,
    })
    expect(t.driver.turnEndsAt).toBeNull()
    expect(t.fake.pending()).toBe(0)
    t.fake.advance(120_000)
    expect(t.acts).toEqual([])

    // Nor once the game is over.
    const over = rigDriver({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    expect(over.driver.turnEndsAt).toBe(30_000)
    over.game.status = GAME_STATUS.FINISHED
    over.driver.schedule()
    expect(over.driver.turnEndsAt).toBeNull()
    expect(over.fake.pending()).toBe(0)
  })
})
