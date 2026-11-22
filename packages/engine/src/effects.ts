import { TRIBUTE_MS } from "./constants.js"
import type { Game } from "./Game.js"
import { GameError } from "./GameError.js"
import { addLog } from "./log.js"
import type { Play } from "./pending.js"
import { pickIndex, shuffle } from "./rng.js"
import {
  activePlayers,
  drawCard,
  endTurn,
  nextPlayerAfter,
  passTurnTo,
} from "./turn.js"

const PEEK_COUNT = 3

function topIds(game: Game): string[] {
  return game.reserve.slice(0, PEEK_COUNT).map((c) => c.id)
}

// Hands the danger over: the new target owes 2 turns plus the turns the
// author had not played yet (the current turn counts as used).
function passDanger(game: Game, targetId: string): void {
  const owed = 2 + (game.turnsOwed - 1)
  passTurnTo(game, targetId, owed)
  addLog(game, { type: "turns", playerId: targetId, owed })
}

export function applyEffect(game: Game, play: Play): void {
  switch (play.effect) {
    case "patate-chaude":
      passDanger(game, nextPlayerAfter(game, play.by).id)
      return
    case "colis-piege": {
      const target = activePlayers(game).find((p) => p.id === play.targetId)
      passDanger(game, (target ?? nextPlayerAfter(game, play.by)).id)
      return
    }
    case "planque":
      endTurn(game)
      return
    case "longue-vue":
      game.peeks[play.by] = topIds(game)
      return
    case "main-habile": {
      const cardIds = topIds(game)
      game.peeks[play.by] = cardIds
      if (cardIds.length > 0) {
        game.pending = { type: "reorder", playerId: play.by, cardIds }
      }
      return
    }
    case "grand-chambard":
      game.reserve = shuffle(game.reserve, game.rng)
      addLog(game, { type: "shuffled", by: play.by })
      game.peeks = {}
      return
    case "fond-de-caisse":
      drawCard(game, "bottom")
      return
    case "tribut": {
      const target = game.getPlayerById(play.targetId as string)
      if (!target || target.eliminated || target.hand.length === 0) {
        nothing(game, play.targetId as string, play.by)
        return
      }
      game.pending = {
        type: "tribute",
        from: target.id,
        to: play.by,
        endsAt: game.clock() + TRIBUTE_MS,
      }
      return
    }
    case "pair": {
      const hand = game.getPlayerById(play.targetId as string)?.hand ?? []
      const card = hand[pickIndex(hand.length, game.rng)]
      if (card) transfer(game, play.targetId as string, play.by, card.id)
      else nothing(game, play.targetId as string, play.by)
      return
    }
    case "brelan": {
      const hand = game.getPlayerById(play.targetId as string)?.hand ?? []
      const card = hand.find((c) => c.kind === play.named)
      if (card) transfer(game, play.targetId as string, play.by, card.id)
      else nothing(game, play.targetId as string, play.by)
      return
    }
    default:
      return
  }
}

export function reorderTop(
  game: Game,
  playerId: string,
  order: string[],
): void {
  const pending = game.pending
  if (pending?.type !== "reorder") throw new GameError("invalid-turn-state")
  if (playerId !== pending.playerId) throw new GameError("not-your-turn")
  const valid =
    order.length === pending.cardIds.length &&
    new Set(order).size === order.length &&
    order.every((id) => pending.cardIds.includes(id))
  if (!valid) throw new GameError("invalid-order")
  const byId = new Map(game.reserve.map((c) => [c.id, c]))
  game.reserve.splice(
    0,
    order.length,
    ...order.map((id) => byId.get(id) as (typeof game.reserve)[number]),
  )
  game.peeks[playerId] = [...order]
  game.pending = null
}

export function nothing(game: Game, from: string, to: string): void {
  addLog(game, { type: "nothing", from, to })
}

function transfer(game: Game, from: string, to: string, cardId: string): void {
  const giver = game.getPlayerById(from)
  const receiver = game.getPlayerById(to)
  const index = giver?.hand.findIndex((c) => c.id === cardId) ?? -1
  if (!giver || !receiver || index === -1) {
    throw new GameError("card-not-in-hand")
  }
  const [card] = giver.hand.splice(index, 1)
  receiver.hand.push(card as (typeof giver.hand)[number])
  addLog(game, { type: "card-taken", from, to, kind: card?.kind })
  game.pending = null
}

export function giveTribute(
  game: Game,
  playerId: string,
  cardId: string,
): void {
  const pending = game.pending
  if (pending?.type !== "tribute") throw new GameError("invalid-turn-state")
  if (playerId !== pending.from) throw new GameError("not-eligible")
  transfer(game, pending.from, pending.to, cardId)
}

export function expireTribute(game: Game): void {
  const pending = game.pending
  if (pending?.type !== "tribute") throw new GameError("invalid-turn-state")
  const hand = game.getPlayerById(pending.from)?.hand ?? []
  const card = hand[pickIndex(hand.length, game.rng)]
  if (!card) {
    game.pending = null
    nothing(game, pending.from, pending.to)
    return
  }
  transfer(game, pending.from, pending.to, card.id)
}
