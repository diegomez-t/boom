import {
  DEFAULT_MAX_PLAYERS,
  DEFAULT_TURN_DURATION,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./constants.js"

export type Visibility = "private" | "public"
export type TurnDuration = 0 | 15 | 30 | 60

export type SettingsState = {
  visibility: Visibility
  turnDuration: TurnDuration
  maxPlayers: number
}

export type SettingsUpdate = Partial<SettingsState>

export class Settings {
  private state: SettingsState = {
    visibility: "private",
    turnDuration: DEFAULT_TURN_DURATION,
    maxPlayers: DEFAULT_MAX_PLAYERS,
  }

  static fromState(s: SettingsState): Settings {
    const settings = new Settings()
    settings.state = { ...s }
    return settings
  }

  update(u: SettingsUpdate): void {
    const next = { ...this.state }
    if (u.visibility !== undefined) next.visibility = u.visibility
    if (u.turnDuration !== undefined) next.turnDuration = u.turnDuration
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
