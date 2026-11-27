export const GAME_STATUS = {
  LOBBY: "lobby",
  PLAYING: "playing",
  FINISHED: "finished",
} as const

export type GameStatus = (typeof GAME_STATUS)[keyof typeof GAME_STATUS]

export const COUNTER_WINDOW_MS = 5000
/** A bot's delay per action, drawn in this range: slow enough to follow. */
export const BOT_DELAY_MS: [number, number] = [1500, 2500]
export const TRIBUTE_MS = 15000
export const DEFUSE_FALLBACK_MS = 30000
export const HAND_DEAL = 7
/** Méga-Pétards in the box. */
export const MEGA_PETARDS_IN_BOX = 9
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 10
export const DEFAULT_MAX_PLAYERS = 6
export const DEFAULT_TURN_DURATION = 30
export const LOG_LIMIT = 50
