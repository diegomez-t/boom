import type { GameAction, GameView, SettingsUpdate } from "@boom/engine"
import type { ErrorCode } from "./errors.js"

export type RoomState = {
  game: GameView
  turnEndsAt: number | null
  // The server's clock when the state was sent, so a client can correct its
  // own clock's skew before reading turnEndsAt or a pending action's endsAt.
  serverNow: number
}

export type PublicGameSummary = {
  code: string
  hostName: string
  hostAvatar: string
  players: number
  maxPlayers: number
  turnDuration: number
}

export type Ack<T = void> = (
  res: { ok: true; data: T } | { ok: false; code: ErrorCode },
) => void

export interface ClientToServerEvents {
  "session:hello": (
    p: { token?: string; name: string; avatar: string },
    ack: Ack<{ token: string; playerId: string; gameCode: string | null }>,
  ) => void
  "game:create": (
    p: { settings: SettingsUpdate },
    ack: Ack<{ code: string }>,
  ) => void
  "game:join": (p: { code: string }, ack: Ack) => void
  "game:leave": (ack: Ack) => void
  "game:away": (ack: Ack) => void
  "game:start": (ack: Ack) => void
  "game:replay": (ack: Ack) => void
  "game:settings": (p: { settings: SettingsUpdate }, ack: Ack) => void
  "game:bot:add": (ack: Ack) => void
  "game:bot:remove": (p: { botId: string }, ack: Ack) => void
  "game:action": (p: { action: GameAction }, ack: Ack) => void
  "lobby:watch": (ack: Ack) => void
  "lobby:unwatch": (ack: Ack) => void
}

export interface ServerToClientEvents {
  "game:state": (s: RoomState) => void
  "lobby:games": (g: PublicGameSummary[]) => void
}
