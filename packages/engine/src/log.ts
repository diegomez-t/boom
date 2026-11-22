import type { CardKind } from "./cards.js"
import { LOG_LIMIT } from "./constants.js"
import type { Game } from "./Game.js"
import type { PlayEffect } from "./pending.js"

export type LogEvent =
  | {
      type: "played"
      by: string
      kinds: CardKind[]
      effect: PlayEffect
      targetId?: string
      named?: CardKind
    }
  | { type: "countered"; by: string }
  | { type: "cancelled" }
  | { type: "drew"; by: string; from: "top" | "bottom" }
  | { type: "defused"; by: string }
  | { type: "exploded"; by: string }
  | { type: "left"; by: string }
  | { type: "shuffled"; by: string }
  | { type: "turns"; playerId: string; owed: number }
  // kind is only visible to from and to (stripped in the views of others).
  | { type: "card-taken"; from: string; to: string; kind?: CardKind }
  // A Paire, Brelan or Tribut by to that took nothing from from.
  | { type: "nothing"; from: string; to: string }
  | { type: "won"; by: string }

// visibleTo: null = public.
export type LogEntry = {
  seq: number
  event: LogEvent
  visibleTo: string[] | null
}

export function addLog(
  game: Game,
  event: LogEvent,
  visibleTo: string[] | null = null,
): void {
  game.logSeq += 1
  game.log.push({ seq: game.logSeq, event, visibleTo })
  if (game.log.length > LOG_LIMIT) {
    game.log.splice(0, game.log.length - LOG_LIMIT)
  }
}
