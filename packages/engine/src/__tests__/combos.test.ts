import { describe, expect, it } from "vitest"
import type { CardKind } from "../cards.js"
import { classifyPlay } from "../combos.js"
import { GameError } from "../GameError.js"
import { rigGame } from "./helpers.js"

function codeOf(fn: () => void): string | undefined {
  try {
    fn()
  } catch (e) {
    return e instanceof GameError ? e.code : undefined
  }
  return undefined
}

describe("classifyPlay", () => {
  const cases: [CardKind[], string | null][] = [
    [["boulon-rouille", "boulon-rouille"], "pair"],
    [["boulon-rouille", "fourre-tout"], "pair"],
    [["fourre-tout", "fourre-tout"], null],
    [["fourre-tout", "fourre-tout", "vieux-ressort"], "brelan"],
    [["boulon-rouille", "vieux-ressort"], null],
    [["planque", "planque"], "pair"],
    [["contrordre", "contrordre"], "pair"],
    [["coupe-meche", "coupe-meche"], null],
    [["grand-chambard", "fourre-tout"], null],
    [["planque", "planque", "planque"], "brelan"],
    [["boulon-rouille"], null],
    [["planque", "planque", "planque", "planque"], null],
  ]
  for (const [kinds, expected] of cases) {
    it(`${kinds.join(" + ")} -> ${expected}`, () => {
      expect(classifyPlay(kinds)).toBe(expected)
    })
  }
})

function setup(p2: CardKind[] = ["tribut", "coupe-meche", "planque"]) {
  return rigGame({
    players: 3,
    hands: {
      p1: ["planque", "planque", "planque", "contrordre"],
      p2,
      p3: ["boulon-rouille"],
    },
    reserve: ["longue-vue", "longue-vue"],
  })
}
const ids = (hand: { id: string }[]) => hand.map((c) => c.id).sort()

describe("pair and brelan", () => {
  it("pair steals a random card", () => {
    const { game } = setup()
    game.apply("p1", {
      type: "play",
      cardIds: ["planque-1", "planque-2"],
      targetId: "p2",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.getPlayerById("p2")?.hand).toHaveLength(2)
    expect(game.getPlayerById("p1")?.hand).toHaveLength(3)
    expect(game.getPlayerById("p1")?.hand.map((c) => c.id)).toContain(
      "tribut-1",
    )
    expect(game.currentPlayerId).toBe("p1")
    expect(game.pending).toBeNull()
  })

  it("brelan takes the named card", () => {
    const { game } = setup()
    game.apply("p1", {
      type: "play",
      cardIds: ["planque-1", "planque-2", "planque-3"],
      targetId: "p2",
      named: "coupe-meche",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.getPlayerById("p1")?.hand.map((c) => c.id)).toEqual([
      "contrordre-1",
      "coupe-meche-1",
    ])
    expect(game.currentPlayerId).toBe("p1")
  })

  it("brelan with a missing card gives nothing", () => {
    const { game } = setup(["tribut"])
    game.apply("p1", {
      type: "play",
      cardIds: ["planque-1", "planque-2", "planque-3"],
      targetId: "p2",
      named: "coupe-meche",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(ids(game.getPlayerById("p2")?.hand ?? [])).toEqual(["tribut-1"])
    expect(game.getPlayerById("p1")?.hand).toHaveLength(1)
    expect(game.toView("p3").log.at(-1)?.event).toEqual({
      type: "nothing",
      from: "p2",
      to: "p1",
    })
  })

  it("brelan cannot name a mega-petard, nor omit the name", () => {
    const { game } = setup()
    const play = (named?: CardKind) => () =>
      game.apply("p1", {
        type: "play",
        cardIds: ["planque-1", "planque-2", "planque-3"],
        targetId: "p2",
        ...(named ? { named } : {}),
      })
    expect(codeOf(play("mega-petard"))).toBe("invalid-combination")
    expect(codeOf(play())).toBe("invalid-combination")
    expect(game.getPlayerById("p1")?.hand).toHaveLength(4)
  })

  it("named on a pair is rejected, a target is required", () => {
    const { game } = setup()
    expect(
      codeOf(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["planque-1", "planque-2"],
          targetId: "p2",
          named: "tribut",
        }),
      ),
    ).toBe("invalid-combination")
    expect(
      codeOf(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["planque-1", "planque-2"],
        }),
      ),
    ).toBe("invalid-target")
    expect(
      codeOf(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["planque-1", "planque-2"],
          targetId: "p1",
        }),
      ),
    ).toBe("invalid-target")
  })

  it("a combination can be countered", () => {
    const { game } = setup(["contrordre", "tribut", "planque"])
    game.apply("p1", {
      type: "play",
      cardIds: ["planque-1", "planque-2"],
      targetId: "p2",
    })
    game.apply("p2", { type: "counter", cardId: "contrordre-2" })
    game.apply("p1", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.getPlayerById("p2")?.hand).toHaveLength(2)
    expect(game.getPlayerById("p1")?.hand).toHaveLength(2)
    expect(ids(game.ashes)).toEqual(["contrordre-2", "planque-1", "planque-2"])
  })

  it("pair against an empty hand does nothing", () => {
    const { game } = setup([])
    game.apply("p1", {
      type: "play",
      cardIds: ["planque-1", "planque-2"],
      targetId: "p2",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.getPlayerById("p1")?.hand).toHaveLength(2)
    expect(game.pending).toBeNull()
    expect(game.currentPlayerId).toBe("p1")
    expect(game.toView("p3").log.at(-1)?.event).toEqual({
      type: "nothing",
      from: "p2",
      to: "p1",
    })
  })

  it("rejects a combination that repeats a card id", () => {
    const { game } = setup()
    expect(
      codeOf(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["planque-1", "planque-1"],
          targetId: "p2",
        }),
      ),
    ).toBe("invalid-combination")
    expect(game.getPlayerById("p1")?.hand).toHaveLength(4)
    expect(game.ashes).toHaveLength(0)
  })
})
