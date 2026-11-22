import { describe, expect, it } from "vitest"
import { GameError } from "../GameError.js"
import { rigGame } from "./helpers.js"

function total(game: ReturnType<typeof rigGame>["game"]): number {
  return (
    game.players.reduce((n, p) => n + p.hand.length, 0) +
    game.reserve.length +
    game.ashes.length +
    (game.pending?.type === "defuse" ? 1 : 0)
  )
}

describe("leaving mid-game", () => {
  it("removing a player who is awaited keeps the game going", () => {
    // The active player.
    const a = rigGame({
      players: 3,
      hands: { p1: ["planque"], p2: ["planque"], p3: ["planque"] },
      reserve: ["planque", "tribut"],
    })
    const count = total(a.game)
    a.game.removePlayer("p1")
    expect(a.game.getPlayersToAct()).toEqual(["p2"])
    expect(a.game.turnsOwed).toBe(1)
    expect(a.game.toView("p2").log.map((e) => e.event)).toEqual([
      { type: "left", by: "p1" },
    ])
    expect(total(a.game)).toBe(count)
    a.game.apply("p2", { type: "draw" })
    expect(a.game.currentPlayerId).toBe("p3")

    // The source of a tribute.
    const b = rigGame({
      players: 3,
      hands: { p1: ["tribut"], p2: ["planque"], p3: ["planque"] },
      reserve: ["planque", "tribut"],
    })
    b.game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    b.game.apply("p2", { type: "pass" })
    b.game.apply("p3", { type: "pass" })
    expect(b.game.pending?.type).toBe("tribute")
    b.game.removePlayer("p2")
    expect(b.game.pending).toBeNull()
    expect(b.game.getPlayersToAct()).toEqual(["p1"])
    b.game.apply("p1", { type: "draw" })
    expect(b.game.currentPlayerId).toBe("p3")

    // An eligible player who has not passed while the others have.
    const c = rigGame({
      players: 3,
      hands: { p1: ["grand-chambard"], p2: ["planque"], p3: ["planque"] },
      reserve: ["planque", "tribut", "longue-vue"],
    })
    c.game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    c.game.apply("p2", { type: "pass" })
    c.game.removePlayer("p3")
    expect(c.game.pending).toBeNull()
    expect(c.game.getPlayersToAct()).toEqual(["p1"])
    expect(c.game.log.map((e) => e.event.type)).toContain("shuffled")

    // A player who is placing the bomb.
    const d = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque"],
    })
    const dCount = total(d.game)
    d.game.apply("p1", { type: "draw" })
    d.game.removePlayer("p1")
    expect(d.game.pending).toBeNull()
    expect(d.game.reserve.map((c) => c.kind).sort()).toEqual([
      "mega-petard",
      "planque",
    ])
    expect(d.game.getPlayersToAct()).toEqual(["p2"])
    expect(total(d.game)).toBe(dCount)
  })

  it("keeps a counter window open while someone eligible still has to answer", () => {
    const { game } = rigGame({
      players: 4,
      hands: { p1: ["grand-chambard"], p2: ["planque"] },
      reserve: ["planque", "tribut"],
    })
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    game.removePlayer("p3")
    expect(game.getPlayersToAct()).toEqual(["p4"])
    game.apply("p4", { type: "pass" })
    expect(game.pending).toBeNull()
  })

  it("lets the other player win when one of two leaves", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["planque"], p2: ["planque"] },
      reserve: ["planque"],
    })
    game.removePlayer("p2")
    expect(game.status).toBe("finished")
    expect(game.winnerId).toBe("p1")
    expect(game.getPlayersToAct()).toEqual([])
    expect(game.toView("p1").log.map((e) => e.event.type)).toEqual([
      "left",
      "won",
    ])
  })

  it("transfers the host when the host leaves", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
    })
    expect(game.hostId).toBe("p1")
    game.removePlayer("p1")
    expect(game.hostId).toBe("p2")
    game.removePlayer("p2")
    expect(game.status).toBe("finished")
    expect(game.hostId).toBe("p3")
  })

  it("skips eliminated players for the new host, and accepts them leaving", () => {
    const { game } = rigGame({
      players: 4,
      hands: {},
      reserve: ["planque"],
    })
    game.removePlayer("p2")
    game.removePlayer("p1")
    expect(game.hostId).toBe("p3")
    game.removePlayer("p2")
    expect(game.players.length).toBe(4)
    expect(game.log.filter((e) => e.event.type === "left").length).toBe(2)
  })

  it("rejects an unknown player", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    expect(() => game.removePlayer("nobody")).toThrow(GameError)
  })

  it("removes a player from a finished game's seats", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    game.removePlayer("p2")
    game.removePlayer("p2")
    expect(game.players.map((p) => p.id)).toEqual(["p1"])
  })
})
