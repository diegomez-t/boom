import { describe, expect, it } from "vitest"
import { Game } from "../Game.js"
import { GameError } from "../GameError.js"
import { Player } from "../Player.js"

const mk = (id: string, isBot = false) =>
  new Player({ id, name: id, avatar: "a", isBot })

function lobby(n: number): Game {
  const game = new Game({ code: "ABCD", hostId: "p1" })
  for (let i = 1; i <= n; i++) game.addPlayer(mk(`p${i}`))
  return game
}

function codeOf(fn: () => void): string | undefined {
  try {
    fn()
  } catch (e) {
    if (e instanceof GameError) return e.code
    throw e
  }
  return undefined
}

describe("lobby", () => {
  it("rejects players beyond maxPlayers", () => {
    const game = lobby(2)
    game.updateSettings({ maxPlayers: 2 })
    expect(codeOf(() => game.addPlayer(mk("p3")))).toBe("game-full")
  })

  it("never lowers maxPlayers below the players already seated", () => {
    const game = lobby(4)
    game.updateSettings({ maxPlayers: 2 })
    expect(game.settings.toJson().maxPlayers).toBe(4)
    expect(game.isFull()).toBe(true)
    game.updateSettings({ maxPlayers: 5 })
    expect(game.settings.toJson().maxPlayers).toBe(5)
  })

  it("rejects joins after start", () => {
    const game = lobby(2)
    game.start()
    expect(codeOf(() => game.addPlayer(mk("p3")))).toBe("game-started")
  })

  it("needs two players to start", () => {
    expect(codeOf(() => lobby(1).start())).toBe("too-few-players")
  })

  it("transfers the host when the host leaves", () => {
    const game = lobby(3)
    game.removePlayer("p1")
    expect(game.hostId).toBe("p2")
    expect(game.players.map((p) => p.id)).toEqual(["p2", "p3"])
  })

  it("never hands the host to a bot or an away player", () => {
    const game = lobby(1)
    game.addPlayer(mk("bot", true))
    game.addPlayer(mk("p2"))
    game.addPlayer(mk("p3"))
    game.setAway("p2", true)
    game.removePlayer("p1")
    expect(game.hostId).toBe("p3")
  })

  it("hands the host over in seat order, wrapping around", () => {
    const game = lobby(3)
    game.hostId = "p3"
    game.removePlayer("p3")
    expect(game.hostId).toBe("p1")
  })

  it("falls back to an away human when no present one is left", () => {
    const game = lobby(1)
    game.addPlayer(mk("bot", true))
    game.addPlayer(mk("p2"))
    game.setAway("p2", true)
    game.removePlayer("p1")
    expect(game.hostId).toBe("p2")
  })

  it("keeps the host when only bots are left", () => {
    const game = lobby(1)
    game.addPlayer(mk("bot", true))
    game.removePlayer("p1")
    expect(game.hostId).toBe("p1")
  })

  it("an away host hands over, and does not take it back on return", () => {
    const game = lobby(1)
    game.addPlayer(mk("bot", true))
    game.addPlayer(mk("p2"))
    game.setAway("p1", true)
    expect(game.hostId).toBe("p2")
    game.setAway("p1", false)
    expect(game.hostId).toBe("p2")
  })

  it("a guest stepping away leaves the host alone", () => {
    const game = lobby(2)
    game.setAway("p2", true)
    expect(game.hostId).toBe("p1")
  })

  it("an away host with only bots left stays host", () => {
    const game = lobby(1)
    game.addPlayer(mk("bot", true))
    game.setAway("p1", true)
    expect(game.hostId).toBe("p1")
  })

  it("rejects settings changes after start", () => {
    const game = lobby(2)
    game.start()
    expect(codeOf(() => game.updateSettings({ maxPlayers: 4 }))).toBe(
      "game-started",
    )
  })

  it("marks a player away", () => {
    const game = lobby(2)
    game.setAway("p2", true)
    expect(game.getPlayerById("p2")?.isAway).toBe(true)
  })

  it("round-trips through toState/fromState", () => {
    const game = lobby(3)
    game.start()
    const copy = Game.fromState(JSON.parse(JSON.stringify(game.toState())))
    expect(copy.toState()).toEqual(game.toState())
  })

  it("backToLobby empties hands and the reserve", () => {
    const game = lobby(2)
    game.start()
    game.status = "finished"
    game.backToLobby()
    expect(game.status).toBe("lobby")
    expect(game.players.every((p) => p.hand.length === 0)).toBe(true)
    expect(game.reserve).toEqual([])
  })
})
