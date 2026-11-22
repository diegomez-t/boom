import type { Card } from "./cards.js"
import type { GameStatus } from "./constants.js"
import type { Game } from "./Game.js"
import type { LogEntry } from "./log.js"
import type { Pending, Play } from "./pending.js"
import type { SettingsState } from "./Settings.js"

export type CardView = Card

export type PlayerView = {
  id: string
  name: string
  avatar: string
  isBot: boolean
  isAway: boolean
  eliminated: boolean
  handCount: number
  hand?: CardView[]
}

export type PendingView =
  | {
      type: "counter-window"
      play: Omit<Play, "cardIds">
      counters: string[]
      eligible: string[]
      passed: string[]
      endsAt: number
    }
  | { type: "tribute"; from: string; to: string; endsAt: number }
  | { type: "defuse"; playerId: string; endsAt: number }
  | { type: "reorder"; playerId: string }

export type GameView = {
  viewerId: string
  code: string
  status: GameStatus
  hostId: string
  settings: SettingsState
  players: PlayerView[]
  currentPlayerId: string | null
  turnsOwed: number
  turnNumber: number
  reserveCount: number
  megaLeft: number
  ashesCount: number
  ashesTop: CardView | null
  pending: PendingView | null
  peek: CardView[] | null
  log: LogEntry[]
  eliminationOrder: string[]
  winnerId: string | null
}

function pendingView(pending: Pending | null): PendingView | null {
  if (!pending) return null
  switch (pending.type) {
    case "counter-window": {
      const { cardIds: _hidden, ...play } = pending.play
      return {
        type: "counter-window",
        play: structuredClone(play),
        counters: [...pending.counters],
        eligible: [...pending.eligible],
        passed: [...pending.passed],
        endsAt: pending.endsAt,
      }
    }
    case "tribute":
      return {
        type: "tribute",
        from: pending.from,
        to: pending.to,
        endsAt: pending.endsAt,
      }
    case "defuse":
      return {
        type: "defuse",
        playerId: pending.playerId,
        endsAt: pending.endsAt,
      }
    case "reorder":
      return { type: "reorder", playerId: pending.playerId }
  }
}

function logFor(log: LogEntry[], viewerId: string): LogEntry[] {
  const visible: LogEntry[] = []
  for (const entry of log) {
    if (entry.visibleTo && !entry.visibleTo.includes(viewerId)) continue
    const { event } = entry
    if (
      event.type === "card-taken" &&
      event.from !== viewerId &&
      event.to !== viewerId
    ) {
      const { kind: _hidden, ...rest } = event
      visible.push({ ...entry, event: rest })
      continue
    }
    visible.push(structuredClone(entry))
  }
  return visible
}

export function buildView(game: Game, viewerId: string): GameView {
  const peekIds = game.peeks[viewerId]
  const byId = new Map(game.reserve.map((c) => [c.id, c]))
  const peek = peekIds
    ? peekIds.flatMap((id) => {
        const card = byId.get(id)
        return card ? [{ ...card }] : []
      })
    : null
  const top = game.ashes[game.ashes.length - 1]
  // Exploded bombs end up in the ashes with the hand of their victim.
  const exploded = game.ashes.filter((c) => c.kind === "mega-petard").length
  return {
    viewerId,
    code: game.code,
    status: game.status,
    hostId: game.hostId,
    settings: game.settings.toJson(),
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      isAway: p.isAway,
      eliminated: p.eliminated,
      handCount: p.hand.length,
      ...(p.id === viewerId ? { hand: p.hand.map((c) => ({ ...c })) } : {}),
    })),
    currentPlayerId: game.currentPlayerId,
    turnsOwed: game.turnsOwed,
    turnNumber: game.turnNumber,
    reserveCount: game.reserve.length,
    megaLeft: Math.max(0, game.megaTotal - exploded),
    ashesCount: game.ashes.length,
    ashesTop: top ? { ...top } : null,
    pending: pendingView(game.pending),
    peek,
    log: logFor(game.log, viewerId),
    eliminationOrder: [...game.eliminationOrder],
    winnerId: game.winnerId,
  }
}
