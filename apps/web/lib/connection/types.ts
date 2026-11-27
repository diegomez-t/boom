import {
  BOT_DELAY_MS,
  type GameAction,
  type SettingsUpdate,
} from "@boom/engine"
import type { ErrorCode, RoomState } from "@boom/protocol"

export class ConnectionError extends Error {
  readonly code: ErrorCode

  constructor(code: ErrorCode) {
    super(code)
    this.name = "ConnectionError"
    this.code = code
  }
}

/** The single abstraction the game screen talks to (local or online). */
export interface GameConnection {
  readonly playerId: string
  /** Calls the listener immediately with the current state when there is one. */
  subscribe(listener: (state: RoomState) => void): () => void
  act(action: GameAction): Promise<void>
  updateSettings(update: SettingsUpdate): Promise<void>
  addBot(): Promise<void>
  removeBot(botId: string): Promise<void>
  start(): Promise<void>
  replay(): Promise<void>
  /** From the menu. Online gives the seat up; solo keeps the save to resume. */
  leave(): Promise<void>
  dispose(): void
}

export type Timing = { botDelayMs: [number, number] }

export const DEFAULT_TIMING: Timing = { botDelayMs: BOT_DELAY_MS }
