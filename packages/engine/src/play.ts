import type { GameAction } from "./actions.js"
import type { Card, CardKind } from "./cards.js"
import { classifyPlay } from "./combos.js"
import { openWindow } from "./counter.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
import { addLog } from "./log.js"
import type { PlayEffect } from "./pending.js"
import { activePlayers } from "./turn.js"

const NEEDS_TARGET: readonly PlayEffect[] = [
  "colis-piege",
  "tribut",
  "pair",
  "brelan",
]

export function startPlay(
  game: Game,
  playerId: string,
  action: Extract<GameAction, { type: "play" }>,
): void {
  if (playerId !== game.currentPlayerId) throw new GameError("not-your-turn")
  if (game.pending) throw new GameError("invalid-turn-state")
  const player = game.getPlayerById(playerId)
  if (!player) throw new GameError("player-not-found")
  const { cardIds } = action
  if (new Set(cardIds).size !== cardIds.length) {
    throw new GameError("invalid-combination")
  }
  const cards = cardIds.map((id) => player.hand.find((c) => c.id === id))
  if (cards.some((c) => !c)) throw new GameError("card-not-in-hand")
  const played = cards as Card[]
  if (played.length === 1 && played[0]?.kind === "contrordre") {
    throw new GameError("nothing-to-counter")
  }
  const kinds = played.map((c) => c.kind)
  const effect = classifyPlay(kinds)
  if (!effect) throw new GameError("invalid-combination")
  if (effect === "brelan") {
    if (!action.named || action.named === "mega-petard") {
      throw new GameError("invalid-combination")
    }
  } else if (action.named !== undefined) {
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
  for (const card of played) {
    player.hand.splice(player.hand.indexOf(card), 1)
    game.ashes.push(card)
  }
  addLog(game, {
    type: "played",
    by: playerId,
    kinds,
    effect,
    ...(targetId !== undefined ? { targetId } : {}),
    ...(effect === "brelan" ? { named: action.named as CardKind } : {}),
  })
  openWindow(game, {
    by: playerId,
    cardIds: played.map((c) => c.id),
    kinds,
    effect,
    ...(targetId !== undefined ? { targetId } : {}),
    ...(effect === "brelan" ? { named: action.named as CardKind } : {}),
  })
}
