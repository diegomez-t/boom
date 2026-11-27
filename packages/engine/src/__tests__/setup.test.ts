import { describe, expect, it } from "vitest"
import { Game } from "../Game.js"
import { Player } from "../Player.js"
import { pickIndex } from "../rng.js"

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Classic: no Coupe-Mèche left in the Réserve, players − 1 Méga-Pétards.
const EXPECTED_RESERVE = [28, 22, 35, 29, 23, 17, 52, 46, 40]
// Expeditive: the 10 Coupe-Mèches and the 9 Méga-Pétards are all in play.
const EXPECTED_EXPEDITIVE = [44, 36, 47, 39, 31, 23, 56, 48, 40]

function seat(n: number, deckMode?: "classic" | "expeditive"): Game {
  const game = new Game({ code: "X", hostId: "p1", rng: mulberry32(n) })
  game.updateSettings({ maxPlayers: 10, deckMode })
  for (let i = 1; i <= n; i++)
    game.addPlayer(
      new Player({ id: `p${i}`, name: `p${i}`, avatar: "a", isBot: false }),
    )
  game.start()
  return game
}

const fusesIn = (cards: { kind: string }[]) =>
  cards.filter((c) => c.kind === "coupe-meche").length

describe("table setup", () => {
  for (let n = 2; n <= 10; n++) {
    it(`sets up ${n} players`, () => {
      const game = new Game({ code: "X", hostId: "p1", rng: mulberry32(n) })
      game.updateSettings({ maxPlayers: 10 })
      for (let i = 1; i <= n; i++)
        game.addPlayer(
          new Player({ id: `p${i}`, name: `p${i}`, avatar: "a", isBot: false }),
        )
      game.start()

      expect(game.reserve).toHaveLength(EXPECTED_RESERVE[n - 2] as number)
      for (const p of game.players) {
        expect(p.hand).toHaveLength(8)
        expect(p.hand.some((c) => c.kind === "coupe-meche")).toBe(true)
        expect(p.hand.some((c) => c.kind === "mega-petard")).toBe(false)
      }
      expect(game.reserve.filter((c) => c.kind === "mega-petard")).toHaveLength(
        n - 1,
      )
      expect(game.megaTotal).toBe(n - 1)
      expect(game.turnsOwed).toBe(1)
      expect(game.status).toBe("playing")
      const expectedFirst = game.players[pickIndex(n, mulberry32(n))]?.id
      expect(game.currentPlayerId).toBe(expectedFirst)
    })

    it(`classic: only the dealt Coupe-Mèches are in play (${n} players)`, () => {
      const game = seat(n)
      expect(fusesIn(game.reserve)).toBe(0)
      for (const p of game.players) expect(fusesIn(p.hand)).toBe(1)
    })

    it(`expeditive: every Coupe-Mèche and Méga-Pétard (${n} players)`, () => {
      const game = seat(n, "expeditive")
      expect(game.reserve).toHaveLength(EXPECTED_EXPEDITIVE[n - 2] as number)
      const all = [...game.players.flatMap((p) => p.hand), ...game.reserve]
      expect(fusesIn(all)).toBe(10)
      expect(fusesIn(game.reserve)).toBe(10 - n)
      expect(game.reserve.filter((c) => c.kind === "mega-petard")).toHaveLength(
        9,
      )
      expect(game.megaTotal).toBe(9)
      for (const p of game.players) {
        expect(p.hand).toHaveLength(8)
        expect(fusesIn(p.hand)).toBe(1)
      }
    })

    it(`card ids say nothing about the kind (${n} players)`, () => {
      const game = new Game({ code: "X", hostId: "p1", rng: mulberry32(n) })
      game.updateSettings({ maxPlayers: 10 })
      for (let i = 1; i <= n; i++)
        game.addPlayer(
          new Player({ id: `p${i}`, name: `p${i}`, avatar: "a", isBot: false }),
        )
      game.start()
      const cards = [...game.players.flatMap((p) => p.hand), ...game.reserve]
      const numbers = cards.map((c) => {
        expect(c.id).toMatch(/^k\d+$/)
        return Number(c.id.slice(1))
      })
      // One id space 1..N, shared by every kind, Méga-Pétards included.
      expect([...numbers].sort((a, b) => a - b)).toEqual(
        Array.from({ length: cards.length }, (_, i) => i + 1),
      )
      // Sorted by id, the kinds are mixed rather than grouped kind by kind.
      const byId = [...cards].sort(
        (a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)),
      )
      const changes = byId.filter(
        (c, i) => i > 0 && c.kind !== byId[i - 1]?.kind,
      ).length
      const kinds = new Set(cards.map((c) => c.kind)).size
      expect(changes).toBeGreaterThan(kinds)
      // The Coupe-Mèches dealt first do not hold the lowest ids.
      const fuses = cards
        .filter((c) => c.kind === "coupe-meche")
        .map((c) => Number(c.id.slice(1)))
      expect(Math.max(...fuses)).toBeGreaterThan(fuses.length)
    })
  }
})
