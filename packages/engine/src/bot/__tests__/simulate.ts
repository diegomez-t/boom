import { buildSeries } from "../../deck.js"
import { Game } from "../../Game.js"
import { Player } from "../../Player.js"
import type { Rng } from "../../rng.js"
import { Settings } from "../../Settings.js"
import { Bot } from "../Bot.js"

export const MAX_ACTIONS = 5000

// Small deterministic PRNG so every simulated game can be replayed.
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function totalCards(game: Game): number {
  const s = game.toState()
  const hands = s.players.reduce((sum, p) => sum + p.hand.length, 0)
  const held = s.pending?.type === "defuse" ? 1 : 0
  return hands + s.reserve.length + s.ashes.length + held
}

export function expectedCards(n: number): number {
  return buildSeries(n).length + (n - 1)
}

export type Simulation = {
  game: Game
  bots: Map<string, Bot>
  clock: { now: number }
}

export function newBotGame(n: number, seed: number): Simulation {
  const clock = { now: 0 }
  const settings = new Settings()
  settings.update({ maxPlayers: n })
  const game = new Game({
    code: `SIM${n}`,
    hostId: "p1",
    settings,
    rng: mulberry32(seed),
    clock: () => clock.now,
  })
  const bots = new Map<string, Bot>()
  for (let i = 1; i <= n; i++) {
    const id = `p${i}`
    game.addPlayer(new Player({ id, name: id, avatar: "bot", isBot: true }))
    bots.set(id, new Bot({ rng: mulberry32(seed * 100 + i) }))
  }
  game.start()
  return { game, bots, clock }
}

// One step: the first player to act whose bot answers plays; when no bot
// answers, the clock jumps past the deadline and the game expires it.
export function step(sim: Simulation): void {
  const { game, bots, clock } = sim
  for (const id of game.getPlayersToAct()) {
    const action = bots.get(id)?.decide(game.toView(id))
    if (action) {
      game.apply(id, action)
      return
    }
  }
  const pending = game.pending
  if (!pending || pending.type === "reorder") {
    throw new Error(`no bot acts and nothing can expire (${pending?.type})`)
  }
  clock.now = pending.endsAt
  game.expire()
}
