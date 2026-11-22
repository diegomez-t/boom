import { COUNTER_WINDOW_MS } from "./constants.js"
import { applyEffect } from "./effects.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
import { addLog } from "./log.js"
import type { Play } from "./pending.js"
import { activePlayers } from "./turn.js"

function eligibleAfter(game: Game, lastPlayerId: string): string[] {
  return activePlayers(game)
    .map((p) => p.id)
    .filter((id) => id !== lastPlayerId)
}

export function openWindow(game: Game, play: Play): void {
  const eligible = eligibleAfter(game, play.by)
  if (eligible.length === 0) {
    game.pending = null
    resolveEffect(game, play)
    return
  }
  game.pending = {
    type: "counter-window",
    play,
    counters: [],
    eligible,
    passed: [],
    endsAt: game.clock() + COUNTER_WINDOW_MS,
  }
}

export function counter(game: Game, playerId: string, cardId: string): void {
  const pending = game.pending
  if (pending?.type !== "counter-window") {
    throw new GameError("invalid-turn-state")
  }
  // "Laisser passer" is final for this window; a new one resets it.
  if (
    !pending.eligible.includes(playerId) ||
    pending.passed.includes(playerId)
  ) {
    throw new GameError("not-eligible")
  }
  const player = game.getPlayerById(playerId)
  const index =
    player?.hand.findIndex((c) => c.id === cardId && c.kind === "contrordre") ??
    -1
  if (!player || index === -1) throw new GameError("card-not-in-hand")
  const [card] = player.hand.splice(index, 1)
  game.ashes.push(card as (typeof game.ashes)[number])
  addLog(game, { type: "countered", by: playerId })
  pending.counters.push(playerId)
  pending.passed = []
  pending.eligible = eligibleAfter(game, playerId)
  pending.endsAt = game.clock() + COUNTER_WINDOW_MS
  if (pending.eligible.length === 0) closeWindow(game)
}

export function pass(game: Game, playerId: string): void {
  const pending = game.pending
  if (pending?.type !== "counter-window") {
    throw new GameError("invalid-turn-state")
  }
  if (!pending.eligible.includes(playerId)) throw new GameError("not-eligible")
  if (pending.passed.includes(playerId)) return
  pending.passed.push(playerId)
  if (pending.eligible.every((id) => pending.passed.includes(id))) {
    closeWindow(game)
  }
}

export function closeWindow(game: Game): void {
  const pending = game.pending
  if (pending?.type !== "counter-window") {
    throw new GameError("invalid-turn-state")
  }
  game.pending = null
  // Odd number of counters: the play is cancelled; even: it applies.
  if (pending.counters.length % 2 === 1) {
    addLog(game, { type: "cancelled" })
    return
  }
  resolveEffect(game, pending.play)
}

export function resolveEffect(game: Game, play: Play): void {
  applyEffect(game, play)
}
