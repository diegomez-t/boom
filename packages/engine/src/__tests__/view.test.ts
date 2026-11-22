import { describe, expect, it } from "vitest"
import { rigGame } from "./helpers.js"

function base() {
  return rigGame({
    players: 3,
    hands: {
      p1: ["longue-vue", "boulon-rouille", "boulon-rouille"],
      p2: ["tribut", "planque"],
      p3: ["contrordre"],
    },
    reserve: ["planque", "tribut", "longue-vue", "mega-petard", "mega-petard"],
  })
}

describe("per-player views", () => {
  it("shows the hand of the viewer only, and counts for everyone", () => {
    const { game } = base()
    const view = game.toView("p1")
    expect(view.viewerId).toBe("p1")
    expect(view.players.map((p) => p.handCount)).toEqual([3, 2, 1])
    expect(view.players[0]?.hand?.map((c) => c.kind)).toEqual([
      "longue-vue",
      "boulon-rouille",
      "boulon-rouille",
    ])
    expect(view.players[1]).not.toHaveProperty("hand")
    expect(view.players[2]).not.toHaveProperty("hand")
    expect(view.reserveCount).toBe(5)
  })

  it("never leaks reserve card ids, except the peek of the viewer", () => {
    const { game } = base()
    const reserveIds = game.toState().reserve.map((c) => c.id)
    for (const id of ["p1", "p2", "p3", "spectator"]) {
      const json = JSON.stringify(game.toView(id))
      for (const rid of reserveIds) expect(json).not.toContain(`"${rid}"`)
    }
    game.apply("p1", { type: "play", cardIds: ["longue-vue-1"] })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    const top = game.toState().reserve.slice(0, 3)
    expect(game.toView("p1").peek).toEqual(top)
    expect(game.toView("p2").peek).toBeNull()
    expect(game.toView("spectator").peek).toBeNull()
    const json2 = JSON.stringify(game.toView("p2"))
    for (const c of top) expect(json2).not.toContain(`"${c.id}"`)
    const rest = game
      .toState()
      .reserve.slice(3)
      .map((c) => c.id)
    const json1 = JSON.stringify(game.toView("p1"))
    for (const rid of rest) expect(json1).not.toContain(`"${rid}"`)
  })

  it("hides the card ids of the counter window and of the defuse", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["boulon-rouille", "boulon-rouille", "coupe-meche"] },
      reserve: ["mega-petard", "planque"],
    })
    game.apply("p1", {
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2"],
      targetId: "p2",
    })
    const view = game.toView("p3")
    expect(view.pending).toMatchObject({
      type: "counter-window",
      play: { by: "p1", effect: "pair", targetId: "p2" },
    })
    expect(JSON.stringify(view.pending)).not.toContain("cardIds")
    expect(view.ashesCount).toBe(2)
    expect(view.ashesTop?.kind).toBe("boulon-rouille")

    const second = rigGame({
      players: 3,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "planque"],
    })
    second.game.apply("p1", { type: "draw" })
    expect(second.game.toView("p2").pending).toEqual({
      type: "defuse",
      playerId: "p1",
      endsAt: 30000,
    })
    expect(JSON.stringify(second.game.toView("p2"))).not.toContain(
      "mega-petard",
    )
  })

  it("exposes a reorder without the card ids", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["main-habile"] },
      reserve: ["planque", "tribut", "longue-vue", "planque"],
    })
    game.apply("p1", { type: "play", cardIds: ["main-habile-1"] })
    game.apply("p2", { type: "pass" })
    expect(game.toView("p2").pending).toEqual({
      type: "reorder",
      playerId: "p1",
    })
  })

  it("shows the tribute without any card", () => {
    const { game } = rigGame({
      players: 2,
      hands: { p1: ["tribut"], p2: ["planque"] },
      reserve: ["planque", "tribut"],
    })
    game.apply("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    game.apply("p2", { type: "pass" })
    expect(game.toView("p1").pending).toMatchObject({
      type: "tribute",
      from: "p2",
      to: "p1",
    })
  })

  it("only shows the kind of a stolen card to the two players involved", () => {
    const { game } = base()
    game.apply("p1", {
      type: "play",
      cardIds: ["boulon-rouille-1", "boulon-rouille-2"],
      targetId: "p2",
    })
    game.apply("p2", { type: "pass" })
    game.apply("p3", { type: "pass" })
    const taken = (id: string) =>
      game.toView(id).log.find((e) => e.event.type === "card-taken")?.event
    expect(taken("p1")).toMatchObject({ from: "p2", to: "p1", kind: "tribut" })
    expect(taken("p2")).toMatchObject({ kind: "tribut" })
    expect(taken("p3")).toEqual({ type: "card-taken", from: "p2", to: "p1" })
    expect(taken("spectator")).not.toHaveProperty("kind")
  })

  it("only shows entries visible to the viewer", () => {
    const { game } = base()
    game.log.push({
      seq: 99,
      event: { type: "left", by: "p3" },
      visibleTo: ["p1"],
    })
    expect(game.toView("p1").log.map((e) => e.seq)).toContain(99)
    expect(game.toView("p2").log.map((e) => e.seq)).not.toContain(99)
    expect(game.toView("spectator").log.map((e) => e.seq)).not.toContain(99)
  })

  it("counts the bombs left in the game", () => {
    const { game } = rigGame({
      players: 3,
      hands: { p1: ["planque"] },
      reserve: ["mega-petard", "mega-petard", "planque"],
    })
    expect(game.toView("p1").megaLeft).toBe(2)
    game.apply("p1", { type: "draw" })
    const view = game.toView("p2")
    expect(view.megaLeft).toBe(1)
    expect(view.eliminationOrder).toEqual(["p1"])
    expect(view.players[0]?.eliminated).toBe(true)
    expect(view.log.map((e) => e.event.type)).toEqual(["drew", "exploded"])
  })

  it("gives a spectator no hand", () => {
    const { game } = base()
    const view = game.toView("spectator")
    expect(view.players.some((p) => "hand" in p)).toBe(false)
    expect(view.peek).toBeNull()
  })

  it("logs the turns, defuse, cancel, shuffle and the win", () => {
    const a = rigGame({
      players: 2,
      hands: { p1: ["patate-chaude"], p2: ["contrordre"] },
      reserve: ["planque"],
    })
    a.game.apply("p1", { type: "play", cardIds: ["patate-chaude-1"] })
    a.game.apply("p2", { type: "counter", cardId: "contrordre-1" })
    a.game.apply("p1", { type: "pass" })
    const kinds = a.game.toView("p1").log.map((e) => e.event.type)
    expect(kinds).toEqual(["played", "countered", "cancelled"])

    const b = rigGame({
      players: 2,
      hands: { p1: ["grand-chambard", "patate-chaude"], p2: [] },
      reserve: ["planque", "tribut"],
    })
    b.game.apply("p1", { type: "play", cardIds: ["grand-chambard-1"] })
    b.game.apply("p2", { type: "pass" })
    b.game.apply("p1", { type: "play", cardIds: ["patate-chaude-1"] })
    b.game.apply("p2", { type: "pass" })
    expect(b.game.toView("p2").log.map((e) => e.event.type)).toEqual([
      "played",
      "shuffled",
      "played",
      "turns",
    ])
    expect(b.game.toView("p2").log.at(-1)?.event).toEqual({
      type: "turns",
      playerId: "p2",
      owed: 2,
    })

    const c = rigGame({
      players: 2,
      hands: { p1: ["coupe-meche"] },
      reserve: ["mega-petard", "mega-petard"],
    })
    c.game.apply("p1", { type: "draw" })
    c.game.apply("p1", { type: "place", position: 1 })
    c.game.apply("p2", { type: "draw" })
    expect(c.game.toView("p1").log.map((e) => e.event.type)).toEqual([
      "drew",
      "defused",
      "drew",
      "exploded",
      "won",
    ])
    expect(c.game.toView("p1").winnerId).toBe("p1")
  })

  it("keeps only the latest log entries", () => {
    const { game } = base()
    for (let i = 0; i < 60; i++) {
      game.log.push({
        seq: ++game.logSeq,
        event: { type: "cancelled" },
        visibleTo: null,
      })
    }
    expect(game.log.length).toBe(60)
    game.apply("p1", { type: "play", cardIds: ["longue-vue-1"] })
    expect(game.log.length).toBe(50)
    expect(game.log.at(-1)?.seq).toBe(game.logSeq)
  })
})
