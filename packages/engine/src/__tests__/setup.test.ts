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

const EXPECTED_RESERVE = [29, 22, 38, 31, 24, 17, 54, 47, 40]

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
