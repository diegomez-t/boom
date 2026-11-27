import {
  DEFAULT_MAX_PLAYERS,
  DEFAULT_TURN_DURATION,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./constants.js"

export type Visibility = "private" | "public"
export type TurnDuration = 0 | 15 | 30 | 60
/**
 * "classic": one Coupe-Mèche per player and none in the Réserve, players − 1
 * Méga-Pétards. "expeditive": every Coupe-Mèche and every Méga-Pétard of the
 * box are in play.
 */
export type DeckMode = "classic" | "expeditive"

export type SettingsState = {
  visibility: Visibility
  turnDuration: TurnDuration
  maxPlayers: number
  /** Whether the table shows how many cards the Réserve holds. */
  showReserveCount: boolean
  deckMode: DeckMode
}

export type SettingsUpdate = Partial<SettingsState>

export class Settings {
  private state: SettingsState = {
    visibility: "private",
    turnDuration: DEFAULT_TURN_DURATION,
    maxPlayers: DEFAULT_MAX_PLAYERS,
    showReserveCount: true,
    deckMode: "classic",
  }

  static fromState(s: Partial<SettingsState>): Settings {
    const settings = new Settings()
    // A state saved before a setting existed takes its default.
    settings.state = { ...settings.state, ...s }
    return settings
  }

  update(u: SettingsUpdate): void {
    const next = { ...this.state }
    if (u.visibility !== undefined) next.visibility = u.visibility
    if (u.turnDuration !== undefined) next.turnDuration = u.turnDuration
    if (u.showReserveCount !== undefined) {
      next.showReserveCount = u.showReserveCount
    }
    if (u.deckMode !== undefined) next.deckMode = u.deckMode
    if (u.maxPlayers !== undefined) {
      next.maxPlayers = Math.min(
        MAX_PLAYERS,
        Math.max(MIN_PLAYERS, Math.trunc(u.maxPlayers)),
      )
    }
    if (next.visibility === "public" && next.turnDuration === 0) {
      next.turnDuration = DEFAULT_TURN_DURATION
    }
    this.state = next
  }

  toJson(): SettingsState {
    return { ...this.state }
  }
}
