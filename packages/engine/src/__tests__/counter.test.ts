import { describe, expect, it } from "vitest"
import { GameError } from "../GameError.js"
import { eliminate } from "../turn.js"
import { rigGame } from "./helpers.js"

function codeOf(fn: () => void): string | undefined {
  try {
    fn()
  } catch (e) {
    return e instanceof GameError ? e.code : undefined
  }
  return undefined
}

const reserve = ["planque", "tribut", "longue-vue", "main-habile"] as const
const ids = (game: { reserve: { id: string }[] }) =>
  game.reserve.map((c) => c.id)

function setup(players = 3) {
  return rigGame({
    players,
    hands: {
      p1: ["grand-chambard", "contrordre"],
      p2: ["contrordre"],
      p3: ["boulon-rouille"],
    },
    reserve: [...reserve],
  })
}

describe("counter window", () => {
  it("playing opens a 3 s window for the others", () => {
    const { game, clock } = setup()
    const before = ids(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(game.pending).toMatchObject({
      type: "counter-window",
      eligible: ["p2", "p3"],
      endsAt: clock.now + 3000,
    })
    expect(game.ashes.map((c) => c.id)).toEqual(["grand-chambard-1"])
    expect(ids(game)).toEqual(before)
  })

  it("everyone passing resolves early", () => {
    const { game } = setup()
    const before = ids(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    expect(game.pending).not.toBeNull()
    game.apply("p3", { type: "pass" })
    expect(game.pending).toBeNull()
    expect(ids(game)).not.toEqual(before)
    expect([...ids(game)].sort()).toEqual([...before].sort())
    game.apply("p1", { type: "draw" })
    expect(game.currentPlayerId).toBe("p2")
  })

  it("expiry resolves", () => {
    const { game, clock } = setup()
    const before = ids(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    clock.advance(3000)
    game.expire()
    expect(game.pending).toBeNull()
    expect(ids(game)).not.toEqual(before)
  })

  it("expire before the deadline throws", () => {
    const { game, clock } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    clock.advance(2999)
    expect(codeOf(() => game.expire())).toBe("deadline-not-reached")
  })

  it("one counter cancels", () => {
    const { game, clock } = setup()
    const before = ids(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    clock.advance(1000)
    game.apply("p2", { type: "counter", cardId: "contrordre-2" })
    expect(game.pending).toMatchObject({
      type: "counter-window",
      eligible: ["p1", "p3"],
      endsAt: clock.now + 3000,
      counters: ["p2"],
    })
    game.apply("p1", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.pending).toBeNull()
    expect(ids(game)).toEqual(before)
    expect(game.ashes.map((c) => c.id)).toEqual([
      "grand-chambard-1",
      "contrordre-2",
    ])
    expect(game.currentPlayerId).toBe("p1")
  })

  it("counter of a counter applies", () => {
    const { game } = setup()
    const before = ids(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "counter", cardId: "contrordre-2" })
    game.apply("p1", { type: "counter", cardId: "contrordre-1" })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.pending).toBeNull()
    expect(ids(game)).not.toEqual(before)
  })

  it("a player who passed cannot counter in the same window", () => {
    const { game } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    expect(
      codeOf(() =>
        game.apply("p2", { type: "counter", cardId: "contrordre-2" }),
      ),
    ).toBe("not-eligible")
    expect(game.getPlayerById("p2")?.hand).toHaveLength(1)
    expect(game.getPlayersToAct()).toEqual(["p3"])
  })

  it("a new window after a counter lets a player who passed counter again", () => {
    const { game } = rigGame({
      players: 3,
      hands: {
        p1: ["grand-chambard"],
        p2: ["contrordre"],
        p3: ["contrordre"],
      },
      reserve: [...reserve],
    })
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "counter", cardId: "contrordre-2" })
    game.apply("p2", { type: "counter", cardId: "contrordre-1" })
    expect(game.pending).toMatchObject({
      type: "counter-window",
      counters: ["p3", "p2"],
    })
  })

  it("the author cannot counter its own card", () => {
    const { game } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(
      codeOf(() =>
        game.apply("p1", { type: "counter", cardId: "contrordre-1" }),
      ),
    ).toBe("not-eligible")
  })

  it("counter without a contrordre throws", () => {
    const { game } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(
      codeOf(() =>
        game.apply("p3", { type: "counter", cardId: "boulon-rouille-1" }),
      ),
    ).toBe("card-not-in-hand")
  })

  it("rejects a pass after the window closed", () => {
    const { game } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    const state = game.toState()
    expect(codeOf(() => game.apply("p2", { type: "pass" }))).toBe(
      "invalid-turn-state",
    )
    expect(game.toState()).toEqual(state)
  })

  it("a lone contrordre on your turn is refused", () => {
    const { game } = setup()
    expect(
      codeOf(() =>
        game.apply("p1", { type: "play", cardIds: ["contrordre-1"] }),
      ),
    ).toBe("nothing-to-counter")
  })

  it("coupe-meche cannot be played", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: [...reserve],
    })
    expect(
      codeOf(() =>
        game.apply("p1", { type: "play", cardIds: ["coupe-meche-1"] }),
      ),
    ).toBe("invalid-combination")
  })

  it("cannot draw while a window is open", () => {
    const { game } = setup()
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(codeOf(() => game.apply("p1", { type: "draw" }))).toBe(
      "invalid-turn-state",
    )
  })

  it("eliminated players are not eligible", () => {
    const { game } = setup()
    eliminate(game, "p3", "left")
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    expect(game.pending).toMatchObject({ eligible: ["p2"] })
  })

  it("targeted cards need another player in play", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["tribut"] },
      reserve: [...reserve],
    })
    for (const targetId of [undefined, "p1", "nobody"]) {
      expect(
        codeOf(() =>
          game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId }),
        ),
      ).toBe("invalid-target")
    }
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    expect(game.pending).toMatchObject({
      play: { effect: "tribut", targetId: "p2" },
    })
  })
})
