import { describe, expect, it } from "vitest"
import {
  expectedCards,
  MAX_ACTIONS,
  newBotGame,
  step,
  totalCards,
} from "./simulate.js"

const SEEDS = [1, 2, 3, 4, 5]
const COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10]

describe("full bot games", () => {
  for (const n of COUNTS) {
    it.each(SEEDS)(`${n} bots finish a game (seed %i)`, (seed) => {
      const sim = newBotGame(n, seed)
      const { game } = sim
      const expected = expectedCards(n)
      expect(totalCards(game)).toBe(expected)
      let actions = 0
      while (game.isPlaying()) {
        expect(actions).toBeLessThan(MAX_ACTIONS)
        step(sim)
        actions++
        expect(totalCards(game)).toBe(expected)
      }
      expect(game.status).toBe("finished")
      const survivors = game.players.filter((p) => !p.eliminated)
      expect(survivors).toHaveLength(1)
      expect(game.winnerId).toBe(survivors[0]?.id)
      expect(game.eliminationOrder).toHaveLength(n - 1)
    })
  }
})
