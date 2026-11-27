import type { GameAction } from "../actions.js"
import { Bot } from "../bot/index.js"
import type { Game } from "../Game.js"
import { GameError } from "../GameError.js"
import { pickIndex, type Rng } from "../rng.js"
import type { TimerHandle, Timers } from "./timers.js"

export type DriverHost = {
  readonly game: Game
  // Applies the action, then calls schedule() (through the broadcast).
  act(playerId: string, action: GameAction): void
  // game.expire(), then schedule().
  expire(): void
}

export type DriverOptions = {
  timers: Timers
  botDelayMs: [number, number]
  rng: Rng
}

type Step = { key: string; handle: TimerHandle }
// Consecutive failed acts of one player at one decision point.
type Failures = { key: string; count: number }

// Failed acts at one decision point after which the driver draws for a player
// whose own turn it is: drawing is always allowed there.
const FAILURES_BEFORE_DRAW = 3
// Once fired, a deadline gets no second shot unless the engine says it is early.
type Deadline = { key: string; handle: TimerHandle; fired: boolean }

// A decision point: a step armed for one never fires in another, or its speed
// would give a hand away. The counter count tells apart two windows opened in
// the same millisecond.
function decisionKey(game: Game): string {
  const pending = game.pending
  if (pending?.type === "counter-window") {
    return `${game.turnNumber}:counter-window:${pending.endsAt}:${pending.counters.length}`
  }
  const endsAt = pending && "endsAt" in pending ? pending.endsAt : ""
  return `${game.turnNumber}:${pending?.type ?? "turn"}:${endsAt}`
}

// Plays for bots, away players and a player whose turn timer ran out, and
// fires the engine's deadlines and the turn timer.
export class GameDriver {
  // When the current turn timer runs out; null when paused, expired or off.
  turnEndsAt: number | null = null
  private readonly host: DriverHost
  private readonly timers: Timers
  private readonly botDelayMs: [number, number]
  private readonly rng: Rng
  // One bot per seat: a bot's memory can never mix seats.
  private readonly bots = new Map<string, Bot>()
  private readonly steps = new Map<string, Step>()
  private readonly failures = new Map<string, Failures>()
  private deadline: Deadline | null = null
  // The turn the timer belongs to, the time it restarts with, the running
  // timer, and the last turn whose timer ran out.
  private timerTurn: number | null = null
  private timerLeftMs = 0
  private turnTimer: { handle: TimerHandle; endsAt: number } | null = null
  private expiredTurn: number | null = null
  private disposed = false

  constructor(host: DriverHost, options: DriverOptions) {
    this.host = host
    this.timers = options.timers
    this.botDelayMs = options.botDelayMs
    this.rng = options.rng
  }

  // To call after every change of state.
  schedule(): void {
    if (this.disposed) return
    this.scheduleTurnTimer()
    const key = decisionKey(this.host.game)
    const driven = this.playersToDrive()
    for (const [id, step] of this.steps) {
      if (step.key !== key || !driven.includes(id)) this.cancelStep(id, step)
    }
    // A step whose decision point is unchanged is kept: re-drawing it on
    // every call would bias the delays.
    for (const id of driven) {
      if (!this.steps.has(id)) this.armStep(id, key)
    }
    this.scheduleDeadline(key)
  }

  // Terminal.
  dispose(): void {
    this.disposed = true
    for (const [id, step] of this.steps) this.cancelStep(id, step)
    this.clearDeadline()
    this.stopTurnTimer()
  }

  private drives(playerId: string): boolean {
    const game = this.host.game
    const player = game.getPlayerById(playerId)
    if (!player) return false
    const timedOut =
      this.expiredTurn === game.turnNumber && playerId === game.currentPlayerId
    return player.isBot || player.isAway || timedOut
  }

  // Idempotent: the time left is taken once when a pause starts, and the
  // timer restarts once when it ends, however often this runs.
  private scheduleTurnTimer(): void {
    const game = this.host.game
    const seconds = game.settings.toJson().turnDuration
    if (!game.isPlaying() || seconds === 0) {
      this.stopTurnTimer()
      this.timerTurn = null
      this.expiredTurn = null
      return
    }
    if (game.turnNumber !== this.timerTurn) {
      this.stopTurnTimer()
      this.timerTurn = game.turnNumber
      this.timerLeftMs = seconds * 1000
    }
    if (this.expiredTurn === game.turnNumber) return
    // The engine dates what it waits on from others (counter window, tribute,
    // defuse): the turn timer waits too. A reorder has no date: it runs on.
    // A play is a move: once it is settled, the player gets the full time
    // again for the next card or the draw.
    const paused = !!game.pending && "endsAt" in game.pending
    if (paused && this.turnTimer) {
      this.timerLeftMs = seconds * 1000
      this.stopTurnTimer()
    } else if (!paused && !this.turnTimer) {
      const turn = game.turnNumber
      const endsAt = this.timers.now() + this.timerLeftMs
      const handle = this.timers.set(
        () => this.fireTurnTimer(turn),
        this.timerLeftMs,
      )
      this.turnTimer = { handle, endsAt }
      this.turnEndsAt = endsAt
    }
  }

  private stopTurnTimer(): void {
    if (this.turnTimer) this.timers.clear(this.turnTimer.handle)
    this.turnTimer = null
    this.turnEndsAt = null
  }

  // The driver plays for the current player until this turn ends.
  private fireTurnTimer(turn: number): void {
    this.turnTimer = null
    this.turnEndsAt = null
    this.expiredTurn = turn
    this.schedule()
  }

  private playersToDrive(): string[] {
    const game = this.host.game
    if (!game.isPlaying()) return []
    return game.getPlayersToAct().filter((id) => this.drives(id))
  }

  private armStep(playerId: string, key: string): void {
    const [min, max] = this.botDelayMs
    const delay = min + pickIndex(max - min + 1, this.rng)
    const handle = this.timers.set(() => this.fireStep(playerId, key), delay)
    this.steps.set(playerId, { key, handle })
  }

  private cancelStep(playerId: string, step: Step): void {
    this.timers.clear(step.handle)
    this.steps.delete(playerId)
  }

  private fireStep(playerId: string, key: string): void {
    this.steps.delete(playerId)
    const game = this.host.game
    if (
      decisionKey(game) !== key ||
      !this.playersToDrive().includes(playerId)
    ) {
      return
    }
    try {
      const action = this.fallsBackToDraw(playerId, key)
        ? ({ type: "draw" } as const)
        : // The action comes from the current view, never from the game.
          this.botFor(playerId).decide(game.toView(playerId))
      if (!action) {
        // A player who must act always has a move: the game could stall.
        console.error(`driver: no move for ${playerId} who must act at ${key}`)
        return
      }
      this.host.act(playerId, action)
      this.failures.delete(playerId)
    } catch (error) {
      console.error(`driver: step for ${playerId} failed`, error)
      const failed = this.failures.get(playerId)
      const count = failed?.key === key ? failed.count + 1 : 1
      this.failures.set(playerId, { key, count })
      this.schedule()
    }
  }

  private botFor(playerId: string): Bot {
    let bot = this.bots.get(playerId)
    if (!bot) {
      bot = new Bot({ rng: this.rng })
      this.bots.set(playerId, bot)
    }
    return bot
  }

  // Outside the player's own turn, the deadlines settle windows and tributes:
  // the bot's own move is retried until then.
  private fallsBackToDraw(playerId: string, key: string): boolean {
    const game = this.host.game
    const failed = this.failures.get(playerId)
    return (
      failed?.key === key &&
      failed.count >= FAILURES_BEFORE_DRAW &&
      game.currentPlayerId === playerId &&
      !game.pending
    )
  }

  private scheduleDeadline(key: string): void {
    const game = this.host.game
    const pending = game.isPlaying() ? game.pending : null
    if (!pending || !("endsAt" in pending)) {
      this.clearDeadline()
      return
    }
    if (this.deadline?.key === key) return
    this.clearDeadline()
    this.armDeadline(key, pending.endsAt, 0)
  }

  private armDeadline(key: string, endsAt: number, minDelay: number): void {
    const delay = Math.max(minDelay, endsAt - this.timers.now())
    const handle = this.timers.set(() => this.fireDeadline(key, endsAt), delay)
    this.deadline = { key, handle, fired: false }
  }

  private clearDeadline(): void {
    if (this.deadline && !this.deadline.fired) {
      this.timers.clear(this.deadline.handle)
    }
    this.deadline = null
  }

  private fireDeadline(key: string, endsAt: number): void {
    if (this.deadline) this.deadline.fired = true
    if (decisionKey(this.host.game) !== key) {
      // The game moved on without schedule(): drop this stale deadline.
      this.deadline = null
      this.schedule()
      return
    }
    try {
      this.host.expire()
    } catch (error) {
      if (error instanceof GameError && error.code === "deadline-not-reached") {
        // Fired early: try again. The 1 ms minimum is intended, so an early
        // timer can never spin at 0 ms.
        if (!this.disposed) this.armDeadline(key, endsAt, 1)
        return
      }
      console.error("driver: deadline expiry failed", error)
      // No second shot at this deadline, but the rest may have moved on.
      this.schedule()
    }
  }
}
