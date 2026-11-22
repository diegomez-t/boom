import { describe, expect, it } from "vitest"
import {
  checkInvariants,
  expectedCards,
  MAX_ACTIONS,
  newBotGame,
  type Simulation,
  step,
  totalCards,
} from "./simulate.js"

const SEEDS = [1, 2, 3, 4, 5]
const SILENT_SEEDS = [11, 12, 13]
const COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10]
// Share of answers to windows, tributes and defuses that bots leave unsaid.
const SILENCE = 0.4

// Plays the game to its end, checking conservation after every step;
// returns how many deadlines expired.
function playToEnd(sim: Simulation, n: number): number {
  const { game } = sim
  const expected = expectedCards(n)
  expect(totalCards(game)).toBe(expected)
  checkInvariants(game, n)
  let actions = 0
  let expired = 0
  while (game.isPlaying()) {
    expect(actions).toBeLessThan(MAX_ACTIONS)
    if (step(sim) === "expired") expired++
    actions++
    expect(totalCards(game)).toBe(expected)
    checkInvariants(game, n)
  }
  expect(game.status).toBe("finished")
  const survivors = game.players.filter((p) => !p.eliminated)
  expect(survivors).toHaveLength(1)
  expect(game.winnerId).toBe(survivors[0]?.id)
  expect(game.eliminationOrder).toHaveLength(n - 1)
  return expired
}

describe("full bot games", () => {
  for (const n of COUNTS) {
    it.each(SEEDS)(`${n} bots finish a game (seed %i)`, (seed) => {
      playToEnd(newBotGame(n, seed), n)
    })
  }
})

describe("full bot games with silent seats", () => {
  for (const n of COUNTS) {
    it.each(SILENT_SEEDS)(
      `${n} bots finish a game, deadlines expiring (seed %i)`,
      (seed) => {
        const sim = newBotGame(n, seed, { silence: SILENCE })
        expect(playToEnd(sim, n)).toBeGreaterThan(0)
      },
    )
  }
})
