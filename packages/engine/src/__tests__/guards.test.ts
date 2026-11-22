import { describe, expect, it } from "vitest"
import { GameError } from "../GameError.js"
import { rigGame } from "./helpers.js"

const code = (fn: () => void) => {
  try {
    fn()
  } catch (e) {
    return e instanceof GameError ? e.code : "other"
  }
  return undefined
}

describe("guards", () => {
  it("resolves a play at once when nobody is left to counter it", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["grand-chambard"] },
      reserve: ["planque", "tribut"],
    })
    const p2 = game.getPlayerById("p2")
    if (p2) p2.eliminated = true
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(game.pending).toBeNull()
    expect(game.log.map((e) => e.event.type)).toEqual(["played", "shuffled"])
  })

  it("rejects counters and passes without a window", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["contrordre"] },
      reserve: ["planque"],
    })
    expect(code(() => game.apply("p2", { type: "counter", cardId: "x" }))).toBe(
      "invalid-turn-state",
    )
    expect(code(() => game.apply("p2", { type: "pass" }))).toBe(
      "invalid-turn-state",
    )
  })

  it("rejects a target for an effect that takes none", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["planque"] },
      reserve: ["planque"],
    })
    expect(
      code(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["planque-1"],
          targetId: "p2",
        }),
      ),
    ).toBe("invalid-target")
  })

  it("an expired tribute from an empty hand ends quietly", () => {
    const { game, clock } = rigGame({
      players: 2,
      hands: { p1: ["tribut"], p2: ["planque"] },
      reserve: ["planque"],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    const p2 = game.getPlayerById("p2")
    if (p2) p2.hand = []
    clock.advance(20_000)
    game.expire()
    expect(game.pending).toBeNull()
  })

  it("reports the host and nobody to act outside a game", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    expect(game.isHost("p1")).toBe(true)
    expect(game.isHost("p2")).toBe(false)
    game.removePlayer("p2")
    expect(game.getPlayersToAct()).toEqual([])
  })

  it("rejects invalid plays", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["boulon-rouille", "planque"], p2: [] },
      reserve: ["planque"],
    })
    const play = (cardIds: string[], extra: object = {}) =>
      code(() => game.apply("p1", { type: "play", cardIds, ...extra }))
    expect(play(["planque-1", "planque-1"])).toBe("invalid-combination")
    expect(play(["ghost-1"])).toBe("card-not-in-hand")
    expect(play(["planque-1"], { named: "planque" })).toBe(
      "invalid-combination",
    )
    expect(play(["boulon-rouille-1", "planque-1"])).toBe("invalid-combination")
  })

  it("steals nothing from an empty hand or a missing kind", () => {
    const pair = rigGame({
      players: 2,
      hands: { p1: ["boulon-rouille", "boulon-rouille"], p2: [] },
      reserve: ["planque"],
    })
    pair.game.apply("p1", {
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2"],
      targetId: "p2",
    })
    pair.game.apply("p2", { type: "pass" })
    expect(pair.game.log.map((e) => e.event.type)).toEqual([
      "played",
      "nothing",
    ])

    const brelan = rigGame({
      players: 2,
      hands: {
        p1: ["boulon-rouille", "boulon-rouille", "boulon-rouille"],
        p2: ["planque"],
      },
      reserve: ["planque"],
    })
    brelan.game.apply("p1", {
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2", "boulon-rouille-3"],
      targetId: "p2",
      named: "tribut",
    })
    brelan.game.apply("p2", { type: "pass" })
    expect(brelan.game.getPlayerById("p2")?.hand.length).toBe(1)

    const hit = rigGame({
      players: 2,
      hands: {
        p1: ["boulon-rouille", "boulon-rouille", "boulon-rouille"],
        p2: ["planque"],
      },
      reserve: ["planque"],
    })
    hit.game.apply("p1", {
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2", "boulon-rouille-3"],
      targetId: "p2",
      named: "planque",
    })
    hit.game.apply("p2", { type: "pass" })
    expect(hit.game.getPlayerById("p1")?.hand.map((c) => c.kind)).toEqual([
      "planque",
    ])
  })

  it("plays a tribute against an empty hand and a trap parcel", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["tribut", "colis-piege"], p2: [], p3: [] },
      reserve: ["planque"],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.pending).toBeNull()
    game.apply("p1", {
      type: "play",
      cardIds: ["colis-piege-1"],
      targetId: "p3",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.currentPlayerId).toBe("p3")
    expect(game.turnsOwed).toBe(2)
  })

  it("guards the lobby operations and the expiry", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["main-habile"] },
      reserve: ["planque", "tribut", "longue-vue"],
    })
    expect(code(() => game.setAway("ghost", true))).toBe("player-not-found")
    expect(code(() => game.updateSettings({ maxPlayers: 4 }))).toBe(
      "game-started",
    )
    expect(code(() => game.start())).toBe("game-started")
    expect(code(() => game.expire())).toBe("invalid-turn-state")
    game.apply("p1", { type: "play", cardIds: ["main-habile-1"] })
    game.apply("p2", { type: "pass" })
    expect(game.pending?.type).toBe("reorder")
    expect(code(() => game.expire())).toBe("invalid-turn-state")
    expect(code(() => game.apply("p2", { type: "reorder", order: [] }))).toBe(
      "not-your-turn",
    )
  })

  it("rejects out-of-turn actions", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["coupe-meche", "planque"], p2: ["planque"] },
      reserve: ["mega-petard", "planque", "tribut"],
    })
    expect(code(() => game.apply("p2", { type: "draw" }))).toBe("not-your-turn")
    expect(code(() => game.apply("p1", { type: "give", cardId: "x" }))).toBe(
      "invalid-turn-state",
    )
    game.apply("p1", { type: "draw" })
    expect(code(() => game.apply("p2", { type: "place", position: 0 }))).toBe(
      "not-your-turn",
    )
    expect(code(() => game.apply("p1", { type: "draw" }))).toBe(
      "invalid-turn-state",
    )
  })

  it("guards the counter window", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["planque", "contrordre"], p2: ["planque"] },
      reserve: ["planque"],
    })
    game.apply("p1", { type: "play", cardIds: ["planque-1"] })
    expect(code(() => game.apply("p1", { type: "pass" }))).toBe("not-eligible")
    expect(
      code(() => game.apply("p1", { type: "counter", cardId: "contrordre-1" })),
    ).toBe("not-eligible")
    expect(
      code(() => game.apply("p2", { type: "counter", cardId: "planque-2" })),
    ).toBe("card-not-in-hand")
    game.apply("p2", { type: "pass" })
    game.apply("p2", { type: "pass" })
    expect(game.getPlayersToAct()).toEqual(["p3"])
  })

  it("refuses actions and expiry outside a game", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    game.removePlayer("p2")
    expect(code(() => game.apply("p1", { type: "draw" }))).toBe("not-playing")
    expect(code(() => game.expire())).toBe("not-playing")
  })
})
