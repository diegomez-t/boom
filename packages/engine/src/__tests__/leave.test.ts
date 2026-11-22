import { describe, expect, it } from "vitest"
import { Game } from "../Game.js"
import { GameError } from "../GameError.js"
import type { Player } from "../Player.js"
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
    expect(
      b.game
        .toView("p3")
        .log.slice(-2)
        .map((e) => e.event),
    ).toEqual([
      { type: "left", by: "p2" },
      { type: "nothing", from: "p2", to: "p1" },
    ])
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

  it("the current player leaving during their own counter window", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["grand-chambard", "planque"] },
      reserve: ["planque", "tribut", "longue-vue"],
    })
    const before = game.reserve.map((c) => c.id)
    const count = total(game)
    game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    game.apply("p2", { type: "pass" })
    game.removePlayer("p1")
    expect(game.pending).toBeNull()
    expect(game.getPlayersToAct()).toEqual(["p2"])
    expect(game.currentPlayerId).toBe("p2")
    expect(game.turnsOwed).toBe(1)
    // The play never resolves.
    expect(game.reserve.map((c) => c.id)).toEqual(before)
    expect(total(game)).toBe(count)
    game.apply("p2", { type: "draw" })
    expect(game.currentPlayerId).toBe("p3")
  })

  it("the current player leaving during their own Main-Habile reorder", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["main-habile"] },
      reserve: ["planque", "tribut", "longue-vue", "mega-petard"],
    })
    game.apply("p1", { type: "play", cardIds: ["main-habile-1"] })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.pending?.type).toBe("reorder")
    game.removePlayer("p1")
    expect(game.pending).toBeNull()
    expect(game.peeks).toEqual({})
    expect(game.getPlayersToAct()).toEqual(["p2"])
    game.apply("p2", { type: "draw" })
    expect(game.currentPlayerId).toBe("p3")
  })

  it("the current player leaving while owed a Tribut", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["tribut"], p2: ["planque", "boulon-rouille"] },
      reserve: ["planque", "tribut"],
    })
    const count = total(game)
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    expect(game.pending).toMatchObject({ type: "tribute", to: "p1" })
    game.removePlayer("p1")
    expect(game.pending).toBeNull()
    expect(game.getPlayersToAct()).toEqual(["p2"])
    expect(game.getPlayerById("p2")?.hand).toHaveLength(2)
    expect(total(game)).toBe(count)
    expect(() => game.expire()).toThrow(GameError)
    game.apply("p2", { type: "draw" })
    expect(game.currentPlayerId).toBe("p3")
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

  it("keeps a leaver's seat in a finished game until back to the lobby", () => {
    const { game } = rigGame({ players: 2, hands: {}, reserve: [] })
    game.removePlayer("p2")
    game.removePlayer("p2")
    expect(game.players.map((p) => p.id)).toEqual(["p1", "p2"])
    expect(game.eliminationOrder).toEqual(["p2"])
    game.backToLobby()
    expect(game.players.map((p) => p.id)).toEqual(["p1"])
  })
})

describe("host hand-over in a running or finished game", () => {
  it("skips bots and away players when the host leaves", () => {
    const { game } = rigGame({
      players: 4,
      hands: {},
      reserve: ["planque"],
      bots: ["p2"],
    })
    game.setAway("p3", true)
    game.removePlayer("p1")
    expect(game.hostId).toBe("p4")
  })

  it("prefers a player still in the game over an eliminated one", () => {
    const { game } = rigGame({ players: 4, hands: {}, reserve: ["planque"] })
    ;(game.getPlayerById("p2") as Player).eliminated = true
    game.removePlayer("p1")
    expect(game.hostId).toBe("p3")
  })

  it("an eliminated human still present can be host to replay", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
      bots: ["p2"],
    })
    ;(game.getPlayerById("p3") as Player).eliminated = true
    game.removePlayer("p1")
    expect(game.status).toBe("finished")
    expect(game.hostId).toBe("p3")
  })

  it("falls back to an away human, else keeps the host", () => {
    const a = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
      bots: ["p2"],
    })
    a.game.setAway("p3", true)
    a.game.removePlayer("p1")
    expect(a.game.hostId).toBe("p3")

    const b = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
      bots: ["p2", "p3"],
    })
    b.game.removePlayer("p1")
    expect(b.game.hostId).toBe("p1")
  })

  it("an away host hands over mid-game and at the end", () => {
    const playing = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
      bots: ["p2"],
    })
    playing.game.setAway("p1", true)
    expect(playing.game.hostId).toBe("p3")
    playing.game.setAway("p1", false)
    expect(playing.game.hostId).toBe("p3")

    const finished = rigGame({ players: 3, hands: {}, reserve: ["planque"] })
    finished.game.removePlayer("p3")
    finished.game.status = "finished"
    finished.game.setAway("p1", true)
    expect(finished.game.hostId).toBe("p2")
  })
})

describe("back to the lobby after departures", () => {
  // p3 leaves mid-game, then p2 explodes: p1 wins.
  function finishedWithoutP3() {
    const rig = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque", "mega-petard"],
    })
    rig.game.removePlayer("p3")
    rig.game.apply("p1", { type: "draw" })
    rig.game.apply("p2", { type: "draw" })
    expect(rig.game.status).toBe("finished")
    expect(rig.game.winnerId).toBe("p1")
    return rig
  }

  it("does not bring back players who left mid-game", () => {
    const { game } = finishedWithoutP3()
    expect(game.getPlayerById("p3")?.left).toBe(true)
    expect(game.getPlayerById("p2")?.left).toBe(false)
    game.backToLobby()
    expect(game.players.map((p) => p.id)).toEqual(["p1", "p2"])
    expect(game.players.every((p) => !p.eliminated && !p.left)).toBe(true)
    expect(game.hostId).toBe("p1")
  })

  it("a host leaving a finished game hands over to a remaining player", () => {
    const { game } = finishedWithoutP3()
    game.removePlayer("p1")
    expect(game.hostId).toBe("p2")
    expect(game.winnerId).toBe("p1")
    expect(game.players.map((p) => p.id)).toEqual(["p1", "p2", "p3"])
    game.backToLobby()
    expect(game.players.map((p) => p.id)).toEqual(["p2"])
    expect(game.hostId).toBe("p2")
  })

  it("a host who left mid-game is not host back in the lobby", () => {
    const { game } = rigGame({
      players: 3,
      hands: {},
      reserve: ["planque"],
    })
    game.removePlayer("p1")
    game.removePlayer("p2")
    expect(game.status).toBe("finished")
    game.backToLobby()
    expect(game.players.map((p) => p.id)).toEqual(["p3"])
    expect(game.hostId).toBe("p3")
  })

  it("keeps the departure through toState/fromState", () => {
    const { game } = finishedWithoutP3()
    const copy = Game.fromState(JSON.parse(JSON.stringify(game.toState())))
    expect(copy.getPlayerById("p3")?.left).toBe(true)
    copy.backToLobby()
    expect(copy.players.map((p) => p.id)).toEqual(["p1", "p2"])
  })
})
