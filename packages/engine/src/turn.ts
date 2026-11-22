import { DEFUSE_FALLBACK_MS, GAME_STATUS } from "./constants.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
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
  // reason is recorded in the log by a later task.
  void reason
  game.ashes.push(...player.hand)
  player.hand = []
  player.eliminated = true
  game.eliminationOrder.push(playerId)
  const survivors = activePlayers(game)
  if (survivors.length <= 1) {
    game.status = GAME_STATUS.FINISHED
    game.winnerId = survivors[0]?.id ?? null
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
  // The Méga-Pétard stays in the drawer's hand until it is placed back.
  player.hand.push(card)
  const ms =
    game.settings.toJson().turnDuration > 0
      ? game.settings.toJson().turnDuration * 1000
      : DEFUSE_FALLBACK_MS
  game.pending = { type: "defuse", playerId, endsAt: game.clock() + ms }
}

export function placeMegaPetard(game: Game, position: number): void {
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position > game.reserve.length
  ) {
    throw new GameError("invalid-position")
  }
  const player = game.getPlayerById(game.currentPlayerId as string) as Player
  const index = player.hand.findIndex((c) => c.kind === "mega-petard")
  const [card] = player.hand.splice(index, 1)
  if (!card) throw new GameError("invalid-turn-state")
  game.reserve.splice(position, 0, card)
  endTurn(game)
}

export function expireDefuse(game: Game): void {
  placeMegaPetard(game, pickIndex(game.reserve.length + 1, game.rng))
}
