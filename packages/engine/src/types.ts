import type { Card } from "./cards.js"
import type { GameStatus } from "./constants.js"
import type { LogEntry } from "./log.js"
import type { PlayerState } from "./Player.js"
import type { Pending } from "./pending.js"
import type { SettingsState } from "./Settings.js"

export type Peeks = Record<string, string[]>

export type GameState = {
  code: string
  status: GameStatus
  hostId: string
  settings: SettingsState
  players: PlayerState[]
  currentPlayerId: string | null
  turnsOwed: number
  turnNumber: number
  reserve: Card[]
  ashes: Card[]
  pending: Pending | null
  log: LogEntry[]
  logSeq: number
  peeks: Peeks
  eliminationOrder: string[]
  winnerId: string | null
  megaTotal: number
}
