import type { GameErrorCode } from "@boom/engine"

export type ErrorCode =
  | GameErrorCode
  | "invalid-payload"
  | "rate-limited"
  | "game-not-found"
  | "not-host"
  | "not-in-game"
  | "session-required"
  | "server-full"
