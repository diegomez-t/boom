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
  }
})
