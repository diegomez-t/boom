import { expect } from "vitest"
import type { Card } from "../../cards.js"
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
  // Classic deck: the Coupe-Mèches not dealt stay in the box.
  const series = buildSeries(n)
  const fuses = series.filter((c) => c.kind === "coupe-meche").length
  return (
    series.length - Math.max(0, fuses - n) + Math.max(0, n - fuses) + (n - 1)
  )
}

// Every card exists once, the n - 1 Méga-Pétards are in the reserve, the
// ashes or being placed (never in a hand), and the views count them right.
export function checkInvariants(game: Game, n: number): void {
  const pending = game.pending
  const held: Card[] = pending?.type === "defuse" ? [pending.card] : []
  const hands = game.players.flatMap((p) => p.hand)
  const all = [...hands, ...game.reserve, ...game.ashes, ...held]
  expect(new Set(all.map((c) => c.id)).size).toBe(all.length)
  const megas = (cards: Card[]) =>
    cards.filter((c) => c.kind === "mega-petard").length
  expect(megas(hands)).toBe(0)
  expect(megas(game.reserve) + megas(game.ashes) + megas(held)).toBe(n - 1)
  const viewer = game.players[0]?.id as string
  expect(game.toView(viewer).megaLeft).toBe(megas(game.reserve) + held.length)
}

export type Simulation = {
  game: Game
  bots: Map<string, Bot>
  clock: { now: number }
  // Share of answers to windows, tributes and defuses left unsaid.
  silence: number
  silent: Rng
}

export function newBotGame(
  n: number,
  seed: number,
  options: { silence?: number } = {},
): Simulation {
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
  return {
    game,
    bots,
    clock,
    silence: options.silence ?? 0,
    silent: mulberry32(seed * 7919),
  }
}

// Only what has a deadline can be left unanswered.
function staysSilent(sim: Simulation): boolean {
  const type = sim.game.pending?.type
  if (sim.silence === 0 || !type || type === "reorder") return false
  return sim.silent() < sim.silence
}

// One step: the first player to act whose bot answers plays; when no bot
// answers (or every answer is left unsaid), the clock jumps past the
// deadline and the game expires it.
export function step(sim: Simulation): "acted" | "expired" {
  const { game, bots, clock } = sim
  for (const id of game.getPlayersToAct()) {
    const action = bots.get(id)?.decide(game.toView(id))
    if (action && !staysSilent(sim)) {
      game.apply(id, action)
      return "acted"
    }
  }
  const pending = game.pending
  if (!pending || pending.type === "reorder") {
    throw new Error(`no bot acts and nothing can expire (${pending?.type})`)
  }
  clock.now = pending.endsAt
  game.expire()
  return "expired"
}
