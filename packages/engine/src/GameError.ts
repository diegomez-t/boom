export type GameErrorCode =
  | "game-full"
  | "game-started"
  | "not-playing"
  | "not-your-turn"
  | "invalid-turn-state"
  | "too-few-players"
  | "too-many-players"
  | "player-not-found"
  | "card-not-in-hand"
  | "invalid-combination"
  | "invalid-target"
  | "nothing-to-counter"
  | "not-eligible"
  | "invalid-position"
  | "invalid-order"
  | "deadline-not-reached"

export class GameError extends Error {
  readonly code: GameErrorCode

  constructor(code: GameErrorCode, message?: string) {
    super(message ?? code)
    this.name = "GameError"
    this.code = code
  }
}
