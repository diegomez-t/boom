import { DEFUSE_FALLBACK_MS, GAME_STATUS } from "./constants.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
import { addLog } from "./log.js"
import type { Player } from "./Player.js"
import { pickIndex } from "./rng.js"

export function activePlayers(game: Game): Player[] {
  return game.players.filter((p) => !p.eliminated)
}

export function nextPlayerAfter(game: Game, playerId: string): Player {
  const n = game.players.length
  const start = game.players.findIndex((p) => p.id === playerId)
  for (let i = 1; i <= n; i++) {
    const candidate = game.players[(start + i) % n] as Player
    if (!candidate.eliminated) return candidate
  }
  throw new GameError("invalid-turn-state")
}

export function passTurnTo(game: Game, playerId: string, owed: number): void {
  // The player whose turn ends stops seeing the top of the reserve.
  if (game.currentPlayerId) delete game.peeks[game.currentPlayerId]
  game.currentPlayerId = playerId
  game.turnsOwed = owed
  game.turnNumber += 1
  game.pending = null
}

export function endTurn(game: Game): void {
  const current = game.currentPlayerId as string
  game.pending = null
  game.turnsOwed -= 1
  if (game.turnsOwed > 0) {
    passTurnTo(game, current, game.turnsOwed)
    return
  }
  passTurnTo(game, nextPlayerAfter(game, current).id, 1)
}

export function eliminate(
  game: Game,
  playerId: string,
  reason: "exploded" | "left",
): void {
  const player = game.getPlayerById(playerId)
  if (!player || player.eliminated) throw new GameError("player-not-found")
  const pending = game.pending
  if (pending?.type === "defuse" && pending.playerId === playerId) {
    // The bomb goes back into the reserve, never to the ashes.
    game.reserve.splice(
      pickIndex(game.reserve.length + 1, game.rng),
      0,
      pending.card,
    )
    game.pending = null
  }
  game.ashes.push(...player.hand)
  player.hand = []
  player.eliminated = true
  game.eliminationOrder.push(playerId)
  delete game.peeks[playerId]
  addLog(game, {
    type: reason === "exploded" ? "exploded" : "left",
    by: playerId,
  })
  const survivors = activePlayers(game)
  if (survivors.length <= 1) {
    game.status = GAME_STATUS.FINISHED
    game.winnerId = survivors[0]?.id ?? null
    if (game.winnerId) addLog(game, { type: "won", by: game.winnerId })
    game.pending = null
    return
  }
  if (game.currentPlayerId === playerId) {
    // Owed turns are lost with the eliminated player.
    passTurnTo(game, nextPlayerAfter(game, playerId).id, 1)
  }
}

export function drawCard(game: Game, from: "top" | "bottom"): void {
  const playerId = game.currentPlayerId as string
  const player = game.getPlayerById(playerId) as Player
  const card = from === "top" ? game.reserve.shift() : game.reserve.pop()
  if (!card) throw new GameError("invalid-turn-state")
  addLog(game, { type: "drew", by: playerId, from })
  if (card.kind !== "mega-petard") {
    player.hand.push(card)
    endTurn(game)
    return
  }
  const index = player.hand.findIndex((c) => c.kind === "coupe-meche")
  if (index === -1) {
    player.hand.push(card)
    eliminate(game, playerId, "exploded")
    return
  }
  const [fuse] = player.hand.splice(index, 1)
  game.ashes.push(fuse as Player["hand"][number])
  addLog(game, { type: "defused", by: playerId })
  // The Méga-Pétard waits in the pending action until it is placed back.
  const { turnDuration } = game.settings.toJson()
  const ms = turnDuration > 0 ? turnDuration * 1000 : DEFUSE_FALLBACK_MS
  game.pending = { type: "defuse", playerId, endsAt: game.clock() + ms, card }
}

export function placeMegaPetard(game: Game, position: number): void {
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position > game.reserve.length
  ) {
    throw new GameError("invalid-position")
  }
  const pending = game.pending
  if (pending?.type !== "defuse") throw new GameError("invalid-turn-state")
  game.reserve.splice(position, 0, pending.card)
  endTurn(game)
}

export function expireDefuse(game: Game): void {
  placeMegaPetard(game, pickIndex(game.reserve.length + 1, game.rng))
}
