import type { GameAction } from "./actions.js"
import type { CardKind } from "./cards.js"
import { openWindow } from "./counter.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
import type { PlayEffect } from "./pending.js"
import { activePlayers } from "./turn.js"

const SINGLE_EFFECTS: readonly PlayEffect[] = [
  "patate-chaude",
  "colis-piege",
  "planque",
  "longue-vue",
  "main-habile",
  "grand-chambard",
  "fond-de-caisse",
  "tribut",
]

const NEEDS_TARGET: readonly PlayEffect[] = ["colis-piege", "tribut"]

export function startPlay(
  game: Game,
  playerId: string,
  action: Extract<GameAction, { type: "play" }>,
): void {
  if (playerId !== game.currentPlayerId) throw new GameError("not-your-turn")
  if (game.pending) throw new GameError("invalid-turn-state")
  const player = game.getPlayerById(playerId)
  if (!player) throw new GameError("player-not-found")
  // Multi-card plays (pair, brelan): Task 7.
  if (action.cardIds.length !== 1) throw new GameError("invalid-combination")
  const card = player.hand.find((c) => c.id === action.cardIds[0])
  if (!card) throw new GameError("card-not-in-hand")
  if (card.kind === "contrordre") throw new GameError("nothing-to-counter")
  const effect = card.kind as PlayEffect
  if (!SINGLE_EFFECTS.includes(effect)) {
    throw new GameError("invalid-combination")
  }
  let targetId: string | undefined
  if (NEEDS_TARGET.includes(effect)) {
    const target = activePlayers(game).find((p) => p.id === action.targetId)
    if (!target || target.id === playerId) throw new GameError("invalid-target")
    targetId = target.id
  } else if (action.targetId !== undefined) {
    throw new GameError("invalid-target")
  }
  player.hand.splice(player.hand.indexOf(card), 1)
  game.ashes.push(card)
  openWindow(game, {
    by: playerId,
    cardIds: [card.id],
    kinds: [card.kind as CardKind],
    effect,
    ...(targetId !== undefined ? { targetId } : {}),
  })
}
