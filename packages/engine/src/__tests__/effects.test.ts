import { describe, expect, it } from "vitest"
import type { CardKind } from "../cards.js"
import type { Game } from "../Game.js"
import { Game as GameClass } from "../Game.js"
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

// Plays a card and lets every other player pass, so the effect resolves.
function playAndResolve(
  game: Game,
  by: string,
  cardId: string,
  targetId?: string,
): void {
  game.apply(by, {
    type: "play",
    cardIds: [cardId],
    ...(targetId ? { targetId } : {}),
  })
  for (const id of game.getPlayersToAct()) game.apply(id, { type: "pass" })
}

const filler: CardKind[] = ["bobine-de-fil", "bobine-de-fil", "bobine-de-fil"]
const ids = (game: Game) => game.reserve.map((c) => c.id)

describe("patate chaude and colis piege", () => {
  it("patate chaude gives 2 turns to the next player", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["patate-chaude", "planque"] },
      reserve: [...filler],
    })
    playAndResolve(game, "p1", "patate-chaude-1")
    expect(game.currentPlayerId).toBe("p2")
    expect(game.turnsOwed).toBe(2)
    expect(game.players[0]?.hand).toHaveLength(1)
  })

  it("stacking on the first owed turn gives 3", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p2: ["patate-chaude"] },
      reserve: [...filler],
      current: "p2",
      turnsOwed: 2,
    })
    playAndResolve(game, "p2", "patate-chaude-1")
    expect(game.currentPlayerId).toBe("p3")
    expect(game.turnsOwed).toBe(3)
  })

  it("stacking on the second owed turn gives 2", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p2: ["patate-chaude"] },
      reserve: [...filler],
      current: "p2",
      turnsOwed: 1,
    })
    playAndResolve(game, "p2", "patate-chaude-1")
    expect(game.currentPlayerId).toBe("p3")
    expect(game.turnsOwed).toBe(2)
  })

  it("colis piege skips the players in between", () => {
    const { game } = rigGame({
      players: 4,
      hands: { p1: ["colis-piege"] },
      reserve: [...filler],
    })
    playAndResolve(game, "p1", "colis-piege-1", "p4")
    expect(game.currentPlayerId).toBe("p4")
    expect(game.turnsOwed).toBe(2)
    game.apply("p4", { type: "draw" })
    expect(game.currentPlayerId).toBe("p4")
    game.apply("p4", { type: "draw" })
    expect(game.currentPlayerId).toBe("p1")
    expect(game.turnsOwed).toBe(1)
  })

  it("colis piege cannot target yourself", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["colis-piege"] },
      reserve: [...filler],
    })
    expect(
      codeOf(() =>
        game.apply("p1", {
          type: "play",
          cardIds: ["colis-piege-1"],
          targetId: "p1",
        }),
      ),
    ).toBe("invalid-target")
  })

  it("a cancelled patate chaude leaves the turn to its author", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["patate-chaude", "grand-chambard"], p2: ["contrordre"] },
      reserve: [...filler],
    })
    game.apply("p1", { type: "play", cardIds: ["patate-chaude-1"] })
    game.apply("p2", { type: "counter", cardId: "contrordre-1" })
    for (const id of game.getPlayersToAct()) game.apply(id, { type: "pass" })
    expect(game.currentPlayerId).toBe("p1")
    playAndResolve(game, "p1", "grand-chambard-1")
    game.apply("p1", { type: "draw" })
    expect(game.currentPlayerId).toBe("p2")
  })
})

describe("planque", () => {
  it("planque cancels only one owed turn", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["planque"] },
      reserve: [...filler],
      turnsOwed: 2,
    })
    playAndResolve(game, "p1", "planque-1")
    expect(game.currentPlayerId).toBe("p1")
    expect(game.turnsOwed).toBe(1)
  })
})

describe("longue vue and main habile", () => {
  const reserve: CardKind[] = [
    "planque",
    "tribut",
    "longue-vue",
    "boulon-rouille",
  ]

  it("longue vue shows the top 3 to the player only", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["longue-vue"] },
      reserve,
    })
    const before = ids(game)
    playAndResolve(game, "p1", "longue-vue-1")
    expect(game.peeks.p1).toEqual(before.slice(0, 3))
    expect(ids(game)).toEqual(before)
    expect(game.currentPlayerId).toBe("p1")
    expect(game.peeks.p2).toBeUndefined()
  })

  it("peeks fewer than 3 cards", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["longue-vue"] },
      reserve: ["planque", "tribut"],
    })
    playAndResolve(game, "p1", "longue-vue-1")
    expect(game.peeks.p1).toHaveLength(2)
  })

  it("peeks are cleared when the turn ends", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["longue-vue"] },
      reserve,
    })
    playAndResolve(game, "p1", "longue-vue-1")
    game.apply("p1", { type: "draw" })
    expect(game.peeks.p1).toBeUndefined()
  })

  it("main habile reorders the top 3", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["main-habile"] },
      reserve,
    })
    const [c1, c2, c3, c4] = ids(game) as [string, string, string, string]
    playAndResolve(game, "p1", "main-habile-1")
    expect(game.pending).toMatchObject({ type: "reorder", playerId: "p1" })
    expect(codeOf(() => game.apply("p1", { type: "draw" }))).toBe(
      "invalid-turn-state",
    )
    expect(
      codeOf(() => game.apply("p2", { type: "reorder", order: [c3, c1, c2] })),
    ).toBe("not-your-turn")
    game.apply("p1", { type: "reorder", order: [c3, c1, c2] })
    expect(ids(game)).toEqual([c3, c1, c2, c4])
    expect(game.peeks.p1).toEqual([c3, c1, c2])
    expect(game.pending).toBeNull()
    expect(game.currentPlayerId).toBe("p1")
  })

  it("main habile rejects a wrong order", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["main-habile"] },
      reserve,
    })
    const [c1, c2, c3, c4] = ids(game) as [string, string, string, string]
    playAndResolve(game, "p1", "main-habile-1")
    for (const order of [
      [c1, c2],
      [c1, c2, c4],
      [c1, c1, c2],
      [c1, c2, c3, c4],
    ]) {
      expect(codeOf(() => game.apply("p1", { type: "reorder", order }))).toBe(
        "invalid-order",
      )
    }
    expect(game.pending).not.toBeNull()
  })
})

describe("grand chambard and fond de caisse", () => {
  it("grand chambard shuffles and clears peeks", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["grand-chambard"] },
      reserve: ["planque", "tribut", "longue-vue", "boulon-rouille"],
    })
    game.peeks = { p1: ["x"], p2: ["y"] }
    const before = ids(game)
    playAndResolve(game, "p1", "grand-chambard-1")
    expect(game.peeks).toEqual({})
    expect([...ids(game)].sort()).toEqual([...before].sort())
    expect(ids(game)).not.toEqual(before)
    expect(game.currentPlayerId).toBe("p1")
  })

  it("fond de caisse draws the bottom card", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["fond-de-caisse"] },
      reserve: ["planque", "mega-petard"],
    })
    playAndResolve(game, "p1", "fond-de-caisse-1")
    expect(game.getPlayerById("p1")?.eliminated).toBe(true)
  })

  it("fond de caisse ends the turn after a normal draw", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["fond-de-caisse"] },
      reserve: ["planque", "tribut"],
    })
    playAndResolve(game, "p1", "fond-de-caisse-1")
    expect(game.getPlayerById("p1")?.hand.map((c) => c.kind)).toEqual([
      "tribut",
    ])
    expect(game.currentPlayerId).toBe("p2")
  })
})

describe("tribut", () => {
  function setup() {
    return rigGame({
      players: 3,
      hands: {
        p1: ["tribut"],
        p2: ["bobine-de-fil", "boulon-rouille"],
      },
      reserve: [...filler],
    })
  }

  it("tribut: the target chooses the card", () => {
    const { game } = setup()
    playAndResolve(game, "p1", "tribut-1", "p2")
    expect(game.pending).toMatchObject({
      type: "tribute",
      from: "p2",
      to: "p1",
    })
    expect(game.getPlayersToAct()).toEqual(["p2"])
    expect(
      codeOf(() =>
        game.apply("p1", { type: "give", cardId: "bobine-de-fil-1" }),
      ),
    ).toBe("not-eligible")
    expect(codeOf(() => game.apply("p2", { type: "draw" }))).toBe(
      "invalid-turn-state",
    )
    expect(
      codeOf(() => game.apply("p2", { type: "give", cardId: "nope" })),
    ).toBe("card-not-in-hand")
    game.apply("p2", { type: "give", cardId: "bobine-de-fil-1" })
    expect(game.getPlayerById("p1")?.hand.map((c) => c.id)).toEqual([
      "bobine-de-fil-1",
    ])
    expect(game.getPlayerById("p2")?.hand).toHaveLength(1)
    expect(game.pending).toBeNull()
    expect(game.currentPlayerId).toBe("p1")
  })

  it("tribut expiry gives a random card", () => {
    const { game, clock } = setup()
    playAndResolve(game, "p1", "tribut-1", "p2")
    expect(codeOf(() => game.expire())).toBe("deadline-not-reached")
    clock.advance(15000)
    game.expire()
    expect(game.getPlayerById("p2")?.hand).toHaveLength(1)
    expect(game.getPlayerById("p1")?.hand).toHaveLength(1)
    expect(game.pending).toBeNull()
  })

  it("tribut against an empty hand does nothing", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["tribut"] },
      reserve: [...filler],
    })
    playAndResolve(game, "p1", "tribut-1", "p2")
    expect(game.pending).toBeNull()
    expect(game.ashes.map((c) => c.id)).toEqual(["tribut-1"])
    expect(game.currentPlayerId).toBe("p1")
    expect(game.toView("p3").log.at(-1)?.event).toEqual({
      type: "nothing",
      from: "p2",
      to: "p1",
    })
  })
})

describe("state round trip", () => {
  it("keeps peeks through toState/fromState", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["longue-vue"] },
      reserve: [...filler],
    })
    playAndResolve(game, "p1", "longue-vue-1")
    const copy = GameClass.fromState(game.toState())
    expect(copy.peeks).toEqual(game.peeks)
  })
})
