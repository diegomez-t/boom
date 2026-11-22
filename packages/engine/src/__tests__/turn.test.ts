import { describe, expect, it } from "vitest"
import { GameError } from "../GameError.js"
import { eliminate } from "../turn.js"
import { rigGame } from "./helpers.js"

const kinds = (cards: { kind: string }[]) => cards.map((c) => c.kind)

function codeOf(fn: () => void): string | undefined {
  try {
    fn()
  } catch (e) {
    return e instanceof GameError ? e.code : undefined
  }
  return undefined
}

describe("draw", () => {
  it("drawing a safe card ends the turn", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque", "tribut"],
    })
    game.apply("p1", { type: "draw" })
    expect(kinds(game.getPlayerById("p1")?.hand ?? [])).toEqual(["planque"])
    expect(game.currentPlayerId).toBe("p2")
    expect(game.turnNumber).toBe(2)
    expect(game.turnsOwed).toBe(1)
  })

  it("draw out of turn throws", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: ["planque"] })
    expect(codeOf(() => game.apply("p2", { type: "draw" }))).toBe(
      "not-your-turn",
    )
  })

  it("apply throws when the game is not playing", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: ["planque"] })
    game.status = "lobby"
    expect(codeOf(() => game.apply("p1", { type: "draw" }))).toBe("not-playing")
  })

  it("unimplemented actions throw invalid-turn-state", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: ["planque"] })
    expect(codeOf(() => game.apply("p1", { type: "pass" }))).toBe(
      "invalid-turn-state",
    )
  })
})

describe("defuse", () => {
  const defuseRig = () =>
    rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque", "tribut"],
    })

  it("defuse with a coupe-meche", () => {
    const { game } = defuseRig()
    game.apply("p1", { type: "draw" })
    expect(kinds(game.ashes)).toEqual(["coupe-meche"])
    expect(game.pending?.type).toBe("defuse")
    expect(game.getPlayersToAct()).toEqual(["p1"])
    game.apply("p1", { type: "place", position: 2 })
    expect(kinds(game.reserve)).toEqual(["planque", "tribut", "mega-petard"])
    expect(game.getPlayerById("p1")?.hand).toEqual([])
    expect(game.pending).toBeNull()
    expect(game.currentPlayerId).toBe("p2")
  })

  it("rejects a position outside the reserve", () => {
    const { game } = defuseRig()
    game.apply("p1", { type: "draw" })
    expect(codeOf(() => game.apply("p1", { type: "place", position: 4 }))).toBe(
      "invalid-position",
    )
    expect(
      codeOf(() => game.apply("p1", { type: "place", position: -1 })),
    ).toBe("invalid-position")
  })

  it("only the defusing player may place", () => {
    const { game } = defuseRig()
    game.apply("p1", { type: "draw" })
    expect(codeOf(() => game.apply("p2", { type: "place", position: 0 }))).toBe(
      "not-your-turn",
    )
  })

  it("defuse expiry places at random", () => {
    const { game, clock } = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque", "tribut"],
      turnDuration: 0,
    })
    game.apply("p1", { type: "draw" })
    expect(codeOf(() => game.expire())).toBe("deadline-not-reached")
    clock.advance(30_000)
    game.expire()
    expect(kinds(game.reserve)).toEqual(["mega-petard", "planque", "tribut"])
    expect(game.currentPlayerId).toBe("p2")
  })

  it("defuse deadline follows the turn duration", () => {
    const { game } = defuseRig()
    game.apply("p1", { type: "draw" })
    expect(game.pending).toMatchObject({ type: "defuse", endsAt: 30_000 })
  })

  it("expire without a timed pending action throws invalid-turn-state", () => {
    const { game } = defuseRig()
    expect(codeOf(() => game.expire())).toBe("invalid-turn-state")
  })

  it("second owed turn after a defuse", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque", "tribut"],
      turnsOwed: 2,
    })
    game.apply("p1", { type: "draw" })
    game.apply("p1", { type: "place", position: 1 })
    expect(game.currentPlayerId).toBe("p1")
    expect(game.turnsOwed).toBe(1)
    expect(game.turnNumber).toBe(2)
  })
})

describe("elimination", () => {
  it("explodes without a coupe-meche", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p2: ["planque"] },
      reserve: ["mega-petard", "tribut"],
      current: "p2",
    })
    game.apply("p2", { type: "draw" })
    const p2 = game.getPlayerById("p2")
    expect(p2?.eliminated).toBe(true)
    expect(p2?.hand).toEqual([])
    expect(kinds(game.ashes).sort()).toEqual(["mega-petard", "planque"])
    expect(game.eliminationOrder).toEqual(["p2"])
    expect(game.status).toBe("playing")
    expect(game.currentPlayerId).toBe("p3")
    expect(game.turnsOwed).toBe(1)
  })

  it("last survivor wins", () => {
    const { game } = rigGame({
      players: 2,
      hands: {},
      reserve: ["mega-petard"],
    })
    game.apply("p1", { type: "draw" })
    expect(game.status).toBe("finished")
    expect(game.winnerId).toBe("p2")
    expect(game.getPlayersToAct()).toEqual([])
  })

  it("owed turns are lost on elimination", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["mega-petard"],
      current: "p2",
      turnsOwed: 2,
    })
    game.apply("p2", { type: "draw" })
    expect(game.currentPlayerId).toBe("p3")
    expect(game.turnsOwed).toBe(1)
  })

  it("the next player skips eliminated players clockwise", () => {
    const { game } = rigGame({
      players: 4,
      hands: {},
      reserve: ["planque", "mega-petard"],
      current: "p4",
    })
    game.getPlayerById("p1")!.eliminated = true
    game.apply("p4", { type: "draw" })
    expect(game.currentPlayerId).toBe("p2")
  })

  it("backToLobby after a finished game", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p2: ["planque"] },
      reserve: ["mega-petard"],
    })
    game.apply("p1", { type: "draw" })
    game.backToLobby()
    expect(game.status).toBe("lobby")
    expect(game.players.every((p) => p.hand.length === 0)).toBe(true)
    expect(game.players.every((p) => !p.eliminated)).toBe(true)
    expect(game.reserve).toEqual([])
    expect(game.ashes).toEqual([])
    expect(game.pending).toBeNull()
    expect(game.winnerId).toBeNull()
  })

  it("backToLobby throws unless the game is finished", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: ["planque"] })
    expect(codeOf(() => game.backToLobby())).toBe("invalid-turn-state")
  })

  it("leaving during a defuse keeps the mega-petard in the reserve", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche", "planque"] },
      reserve: ["mega-petard", "tribut"],
    })
    game.apply("p1", { type: "draw" })
    eliminate(game, "p1", "left")
    expect(game.reserve.filter((c) => c.kind === "mega-petard")).toHaveLength(1)
    expect(game.ashes.some((c) => c.kind === "mega-petard")).toBe(false)
    expect(game.pending).toBeNull()
    expect(game.currentPlayerId).toBe("p2")
  })

  it("turnNumber increments after an explosion", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["mega-petard"],
    })
    game.apply("p1", { type: "draw" })
    expect(game.turnNumber).toBe(2)
  })

  it("guards invalid actions around a defuse", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque"],
    })
    expect(codeOf(() => game.apply("p1", { type: "place", position: 0 }))).toBe(
      "invalid-turn-state",
    )
    game.apply("p1", { type: "draw" })
    expect(codeOf(() => game.apply("p1", { type: "draw" }))).toBe(
      "invalid-turn-state",
    )
    expect(codeOf(() => game.apply("p2", { type: "draw" }))).toBe(
      "not-your-turn",
    )
  })
})
