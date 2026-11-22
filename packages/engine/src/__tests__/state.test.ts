import { describe, expect, it } from "vitest"
import { Game } from "../Game.js"
import { rigGame } from "./helpers.js"

const roundTrip = (game: Game, now: () => number = () => 0): Game =>
  Game.fromState(JSON.parse(JSON.stringify(game.toState())), {
    clock: now,
    rng: () => 0,
  })

describe("save state", () => {
  it("restores the same view for each player, mid counter window", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["longue-vue", "boulon-rouille"],
        p2: ["contrordre"],
        p3: ["planque"],
      },
      reserve: ["planque", "tribut", "longue-vue", "mega-petard"],
    })
    game.apply("p1", { type: "play", cardIds: ["longue-vue-1"] })
    game.apply("p2", { type: "counter", cardId: "contrordre-1" })
    expect(game.pending?.type).toBe("counter-window")
    const restored = roundTrip(game)
    for (const id of ["p1", "p2", "p3", "spectator"]) {
      expect(restored.toView(id)).toEqual(game.toView(id))
    }
    restored.apply("p3", { type: "pass" })
    restored.apply("p1", { type: "pass" })
    expect(restored.pending).toBeNull()
  })

  it("a restored game can expire a stale deadline", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["tribut"], p2: ["planque", "boulon-rouille"] },
      reserve: ["planque"],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    expect(game.pending?.type).toBe("tribute")
    const restored = roundTrip(game, () => 20_000)
    restored.expire()
    expect(restored.pending).toBeNull()
    expect(restored.players[0]?.hand.length).toBe(1)
    expect(restored.players[1]?.hand.length).toBe(1)
  })
})
