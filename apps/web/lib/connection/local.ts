import {
  type DriverHost,
  Game,
  type GameAction,
  GameDriver,
  GameError,
  type GameState,
  Player,
  type Rng,
  type SettingsUpdate,
} from "@boom/engine"
import { BOT_NAMES, type RoomState, randomAvatar } from "@boom/protocol"
import type { Profile } from "../profile"
import { browserTimers, webRng } from "../random"
import { defaultStorage, readJson, writeJson } from "../storage"
import {
  ConnectionError,
  DEFAULT_TIMING,
  type GameConnection,
  type Timing,
} from "./types"

export const SOLO_SAVE_KEY = "boom:solo"

const HUMAN_ID = "me"
const SOLO_CODE = "SOLO00"

/** Next free `bot-<n>` id (ignoring non-bot ids) and its BOT_NAMES name. */
export function nextBot(ids: string[]) {
  const taken = ids.map((id) => Number(/^bot-(\d+)$/.exec(id)?.[1] ?? 0))
  const n = Math.max(0, ...taken) + 1
  return { id: `bot-${n}`, name: BOT_NAMES[(n - 1) % BOT_NAMES.length] }
}

const clock = () => Date.now()

class LocalConnection implements GameConnection {
  readonly playerId = HUMAN_ID

  private readonly listeners = new Set<(state: RoomState) => void>()
  private readonly driver: GameDriver
  private disposed = false

  constructor(
    private readonly game: Game,
    private readonly storage: Storage | null,
    timing: Timing,
  ) {
    // The driver calls back into the connection for the moves it makes: the
    // bots' and the deadlines'. Their errors belong to the driver.
    const host: DriverHost = {
      game,
      act: (id, action) => {
        game.apply(id, action)
        this.commit()
      },
      expire: () => {
        game.expire()
        this.commit()
      },
    }
    this.driver = new GameDriver(host, {
      timers: browserTimers,
      botDelayMs: timing.botDelayMs,
      rng: game.rng,
    })
    this.driver.schedule()
  }

  subscribe(listener: (state: RoomState) => void) {
    this.listeners.add(listener)
    this.notify(listener, this.state())
    return () => void this.listeners.delete(listener)
  }

  act(action: GameAction) {
    return this.run(() => this.game.apply(HUMAN_ID, action))
  }

  updateSettings(update: SettingsUpdate) {
    return this.run(() => this.game.updateSettings(update))
  }

  addBot() {
    return this.run(() => {
      const { id, name } = nextBot(this.game.players.map((p) => p.id))
      const avatar = randomAvatar(this.game.players.map((p) => p.avatar))
      this.game.addPlayer(new Player({ id, name, avatar, isBot: true }))
    })
  }

  removeBot(botId: string) {
    return this.run(() => this.game.removePlayer(botId))
  }

  start() {
    return this.run(() => this.game.start())
  }

  replay() {
    return this.run(() => {
      this.game.backToLobby()
      this.game.start()
    })
  }

  /**
   * Like online, leaving only steps away: the save stays for « Reprendre ».
   * It goes when the game ends, once I am out, or with a new solo game.
   */
  async leave() {
    this.dispose()
  }

  dispose() {
    this.disposed = true
    this.driver.dispose()
    this.listeners.clear()
  }

  private state(): RoomState {
    return {
      game: this.game.toView(HUMAN_ID),
      turnEndsAt: this.driver.turnEndsAt,
      serverNow: Date.now(),
    }
  }

  /** The human's own change: a game error becomes a ConnectionError. */
  private async run(change: () => void) {
    if (this.disposed) return
    try {
      change()
    } catch (error) {
      throw error instanceof GameError ? new ConnectionError(error.code) : error
    }
    this.commit()
  }

  /** Persist, plan the next automatic step, then tell the listeners. */
  private commit() {
    if (this.disposed) return
    // Once over for me, there is nothing left to resume.
    if (!resumable(this.game)) removeSave(this.storage)
    else writeJson(SOLO_SAVE_KEY, this.game.toState(), this.storage)
    this.driver.schedule()
    const state = this.state()
    for (const listener of [...this.listeners]) this.notify(listener, state)
  }

  private notify(listener: (state: RoomState) => void, state: RoomState) {
    try {
      listener(state)
    } catch (error) {
      console.error(error)
    }
  }
}

export function createLocalConnection(p: {
  profile: Profile
  botCount: number
  settings: SettingsUpdate
  storage?: Storage
  timing?: Timing
  /** Tests only: a fixed random source for the deal, the first player, the bots. */
  rng?: Rng
}): GameConnection {
  const storage = p.storage ?? defaultStorage()
  const game = new Game({
    code: SOLO_CODE,
    hostId: HUMAN_ID,
    rng: p.rng ?? webRng,
    clock,
  })
  game.updateSettings(p.settings)
  game.addPlayer(new Player({ id: HUMAN_ID, ...p.profile, isBot: false }))
  for (let i = 1; i <= p.botCount; i++) {
    const { id, name } = nextBot(game.players.map((player) => player.id))
    game.addPlayer(
      new Player({
        id,
        name,
        avatar: randomAvatar(game.players.map((player) => player.avatar)),
        isBot: true,
      }),
    )
  }
  game.start()
  writeJson(SOLO_SAVE_KEY, game.toState(), storage)
  return new LocalConnection(game, storage, p.timing ?? DEFAULT_TIMING)
}

/** A game in progress where I still play. */
function resumable(game: Game): boolean {
  const me = game.getPlayerById(HUMAN_ID)
  return game.isPlaying() && me !== undefined && !me.eliminated
}

/**
 * A save is only a game in progress with the human still in it, that the
 * game screen can show (an older shape may lack fields the view needs).
 */
function parseSave(value: unknown): Game | null {
  if (typeof value !== "object" || value === null) return null
  try {
    const game = Game.fromState(value as GameState, { rng: webRng, clock })
    if (!resumable(game) || game.players.length < 2) return null
    game.toView(HUMAN_ID)
    return game
  } catch {
    return null
  }
}

/** The saved game; a save that cannot be resumed is removed. */
function loadSave(storage: Storage | null): Game | null {
  const game = readJson(SOLO_SAVE_KEY, parseSave, storage)
  if (!game) removeSave(storage)
  return game
}

function removeSave(storage: Storage | null) {
  try {
    storage?.removeItem(SOLO_SAVE_KEY)
  } catch {
    // storage unavailable: nothing to remove
  }
}

/** Whether a resumable solo game is saved; starts nothing, drops a bad save. */
export function hasSoloSave(storage?: Storage): boolean {
  return loadSave(storage ?? defaultStorage()) !== null
}

export function resumeLocalConnection(p: {
  storage?: Storage
  timing?: Timing
}): GameConnection | null {
  const storage = p.storage ?? defaultStorage()
  const game = loadSave(storage)
  return game
    ? new LocalConnection(game, storage, p.timing ?? DEFAULT_TIMING)
    : null
}
