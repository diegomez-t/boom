import { describe, expect, it } from "vitest"
import { rigGame } from "../../__tests__/helpers.js"
import type { CardKind } from "../../cards.js"
import { Game } from "../../Game.js"
import { Bot } from "../Bot.js"
import { drawRisk } from "../risk.js"
import { newBotGame, step } from "./simulate.js"

const SAFE: CardKind[] = Array.from({ length: 20 }, () => "boulon-rouille")

describe("drawRisk", () => {
  it("is the share of Méga-Pétards left in the reserve", () => {
    const { game } = rigGame({
      players: 2,
      hands: {},
      reserve: ["mega-petard", "planque", "tribut", "planque"],
    })
    expect(drawRisk(game.toView("p1"))).toBe(0.25)
  })

  it("is 1 or 0 once the top card is known", () => {
    const { game } = rigGame({
      players: 2,
      hands: {},
      reserve: ["mega-petard", "planque", "tribut", "planque"],
    })
    game.peeks.p1 = ["mega-petard-1"]
    expect(drawRisk(game.toView("p1"))).toBe(1)
    game.reserve.reverse()
    game.peeks.p1 = ["planque-2"]
    expect(drawRisk(game.toView("p1"))).toBe(0)
  })

  it("is 0 with an empty reserve", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    expect(drawRisk(game.toView("p1"))).toBe(0)
  })
})

describe("Bot", () => {
  const bot = new Bot({ rng: () => 0 })

  it("avoids a known mega-petard", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["longue-vue", "planque", "coupe-meche"] },
      reserve: ["mega-petard", "planque", "tribut"],
    })
    game.apply("p1", { type: "play", cardIds: ["longue-vue-1"] })
    game.apply("p2", { type: "pass" })
    expect(bot.decide(game.toView("p1"))).toEqual({
      type: "play",
      cardIds: ["planque-1"],
    })
  })

  it("looks at the reserve when the risk is high", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["longue-vue", "coupe-meche"] },
      reserve: ["planque", "mega-petard", "tribut"],
    })
    expect(bot.decide(game.toView("p1"))).toEqual({
      type: "play",
      cardIds: ["longue-vue-1"],
    })
    game.apply("p1", { type: "play", cardIds: ["longue-vue-1"] })
    game.apply("p2", { type: "pass" })
    // The top is known and safe: it does not look again, it draws.
    expect(bot.decide(game.toView("p1"))).toEqual({ type: "draw" })
  })

  it("draws when safe", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["planque", "longue-vue", "coupe-meche"] },
      reserve: [...SAFE, "mega-petard"],
    })
    expect(bot.decide(game.toView("p1"))).toEqual({ type: "draw" })
  })

  it("steals a coupe-meche with a brelan when it has none", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["boulon-rouille", "fourre-tout", "boulon-rouille"],
        p2: ["planque"],
        p3: ["planque", "tribut"],
      },
      reserve: [...SAFE],
    })
    expect(bot.decide(game.toView("p1"))).toEqual({
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2", "fourre-tout-1"],
      targetId: "p3",
      named: "coupe-meche",
    })
  })

  it("counters a patate chaude aimed at it", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["patate-chaude"],
        p2: ["contrordre"],
        p3: ["contrordre"],
      },
      reserve: [...SAFE],
    })
    game.apply("p1", { type: "play", cardIds: ["patate-chaude-1"] })
    expect(bot.decide(game.toView("p2"))).toEqual({
      type: "counter",
      cardId: "contrordre-1",
    })
  })

  it("counters back when its own esquive is cancelled", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["planque", "contrordre"],
        p2: ["contrordre"],
        p3: [],
      },
      reserve: [...SAFE],
    })
    game.apply("p1", { type: "play", cardIds: ["planque-1"] })
    game.apply("p2", { type: "counter", cardId: "contrordre-2" })
    expect(bot.decide(game.toView("p1"))).toEqual({
      type: "counter",
      cardId: "contrordre-1",
    })
  })

  it("passes when the play does not hurt it", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["patate-chaude", "colis-piege"],
        p2: ["contrordre"],
        p3: ["contrordre"],
      },
      reserve: [...SAFE],
    })
    game.apply("p1", { type: "play", cardIds: ["patate-chaude-1"] })
    // p2 is next, not p3.
    expect(bot.decide(game.toView("p3"))).toEqual({ type: "pass" })
    game.apply("p2", { type: "counter", cardId: "contrordre-1" })
    // Already cancelled: p2 has no reason to counter again.
    expect(bot.decide(game.toView("p3"))).toEqual({ type: "pass" })
  })

  it("never gives a coupe-meche if it has another card", () => {
    const { game } = rigGame({
      players: 2,
      hands: {
        p1: ["tribut", "tribut"],
        p2: ["coupe-meche", "planque", "coupe-meche"],
      },
      reserve: [...SAFE],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    expect(bot.decide(game.toView("p2"))).toEqual({
      type: "give",
      cardId: "planque-1",
    })
  })

  it("gives an unpaired camelote first, then a fourre-tout", () => {
    const { game } = rigGame({
      players: 2,
      hands: {
        p1: ["tribut", "tribut"],
        p2: [
          "planque",
          "fourre-tout",
          "vieux-ressort",
          "vieux-ressort",
          "bobine-de-fil",
        ],
      },
      reserve: [...SAFE],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    expect(bot.decide(game.toView("p2"))).toEqual({
      type: "give",
      cardId: "bobine-de-fil-1",
    })
    game.apply("p2", { type: "give", cardId: "bobine-de-fil-1" })
    game.apply("p1", { type: "play", cardIds: ["tribut-2"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    expect(bot.decide(game.toView("p2"))).toEqual({
      type: "give",
      cardId: "fourre-tout-1",
    })
  })

  it("places the mega-petard on top half the time, else anywhere", () => {
    const defuse = () => {
      const { game } = rigGame({
        players: 2,
        hands: { p1: ["coupe-meche"] },
        reserve: ["mega-petard", "planque", "tribut"],
      })
      game.apply("p1", { type: "draw" })
      expect(game.pending?.type).toBe("defuse")
      return game.toView("p1")
    }
    const sequence = (...values: number[]) => {
      let i = 0
      return () => values[i++] ?? 0
    }
    expect(bot.decide(defuse())).toEqual({ type: "place", position: 0 })
    // Not on top: a uniform position among the 3 (reserveCount 2, plus 1).
    const deep = new Bot({ rng: sequence(0.5, 0.99) })
    expect(deep.decide(defuse())).toEqual({ type: "place", position: 2 })
    const middle = new Bot({ rng: sequence(0.9, 0.4) })
    expect(middle.decide(defuse())).toEqual({ type: "place", position: 1 })
  })

  it("sends seen mega-petards to the bottom of the three", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["main-habile"] },
      reserve: ["mega-petard", "planque", "mega-petard", "tribut"],
    })
    game.apply("p1", { type: "play", cardIds: ["main-habile-1"] })
    game.apply("p2", { type: "pass" })
    expect(game.pending?.type).toBe("reorder")
    expect(bot.decide(game.toView("p1"))).toEqual({
      type: "reorder",
      order: ["planque-1", "mega-petard-1", "mega-petard-2"],
    })
  })

  it("returns null when it is not its turn to act", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["tribut", "planque"],
        p2: ["contrordre", "planque"],
        p3: ["boulon-rouille"],
      },
      reserve: [...SAFE],
    })
    const check = () => {
      const toAct = game.getPlayersToAct()
      for (const id of ["p1", "p2", "p3"]) {
        const action = bot.decide(game.toView(id))
        expect(action === null, `${id} acting`).toBe(!toAct.includes(id))
      }
    }
    check() // p1's turn, nothing pending
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    check() // counter window: p2 and p3
    game.apply("p3", { type: "pass" })
    check() // p3 already passed
    game.apply("p2", { type: "pass" })
    check() // tribute: only p2
    game.status = "finished"
    for (const id of ["p1", "p2", "p3"]) {
      expect(bot.decide(game.toView(id))).toBeNull()
    }
  })

  it("every returned action is legal", () => {
    let checked = 0
    for (const [n, seed] of [
      [2, 11],
      [4, 12],
      [7, 13],
      [10, 14],
    ] as const) {
      const sim = newBotGame(n, seed)
      const { game, bots } = sim
      while (game.isPlaying() && checked < 200) {
        const toAct = game.getPlayersToAct()
        for (const p of game.players) {
          const action = bots.get(p.id)?.decide(game.toView(p.id)) ?? null
          expect(action === null).toBe(!toAct.includes(p.id))
          if (!action) continue
          const replay = Game.fromState(game.toState(), {
            rng: () => 0.5,
            clock: () => sim.clock.now,
          })
          expect(() => replay.apply(p.id, action)).not.toThrow()
          checked++
        }
        step(sim)
      }
    }
    expect(checked).toBeGreaterThanOrEqual(200)
  })
})
