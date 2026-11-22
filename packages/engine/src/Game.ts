import type { Card } from "./cards.js"
import {
  GAME_STATUS,
  type GameStatus,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./constants.js"
import { GameError } from "./GameError.js"
import { Player } from "./Player.js"
import { type Clock, pickIndex, type Rng } from "./rng.js"
import { Settings, type SettingsUpdate } from "./Settings.js"
import { setUpTable } from "./setup.js"
import type { GameState, LogEntry, Peeks, Pending } from "./types.js"

export type GameDeps = { rng?: Rng; clock?: Clock }

export class Game {
  readonly code: string
  status: GameStatus = GAME_STATUS.LOBBY
  hostId: string
  players: Player[] = []
  settings: Settings
  currentPlayerId: string | null = null
  turnsOwed = 1
  turnNumber = 1
  reserve: Card[] = []
  ashes: Card[] = []
  pending: Pending | null = null
  log: LogEntry[] = []
  logSeq = 0
  peeks: Peeks = {}
  eliminationOrder: string[] = []
  winnerId: string | null = null
  megaTotal = 0
  protected rng: Rng
  protected clock: Clock

  constructor(
    p: { code: string; hostId: string; settings?: Settings } & GameDeps,
  ) {
    this.code = p.code
    this.hostId = p.hostId
    this.settings = p.settings ?? new Settings()
    this.rng = p.rng ?? Math.random
    this.clock = p.clock ?? Date.now
  }

  static fromState(state: GameState, deps: GameDeps = {}): Game {
    const game = new Game({
      code: state.code,
      hostId: state.hostId,
      settings: Settings.fromState(state.settings),
      ...deps,
    })
    game.status = state.status
    game.players = state.players.map((p) => Player.fromState(p))
    game.currentPlayerId = state.currentPlayerId
    game.turnsOwed = state.turnsOwed
    game.turnNumber = state.turnNumber
    game.reserve = state.reserve.map((c) => ({ ...c }))
    game.ashes = state.ashes.map((c) => ({ ...c }))
    game.pending = structuredClone(state.pending)
    game.log = structuredClone(state.log)
    game.logSeq = state.logSeq
    game.peeks = structuredClone(state.peeks)
    game.eliminationOrder = [...state.eliminationOrder]
    game.winnerId = state.winnerId
    game.megaTotal = state.megaTotal
    return game
  }

  toState(): GameState {
    return {
      code: this.code,
      status: this.status,
      hostId: this.hostId,
      settings: this.settings.toJson(),
      players: this.players.map((p) => p.toState()),
      currentPlayerId: this.currentPlayerId,
      turnsOwed: this.turnsOwed,
      turnNumber: this.turnNumber,
      reserve: this.reserve.map((c) => ({ ...c })),
      ashes: this.ashes.map((c) => ({ ...c })),
      pending: structuredClone(this.pending),
      log: structuredClone(this.log),
      logSeq: this.logSeq,
      peeks: structuredClone(this.peeks),
      eliminationOrder: [...this.eliminationOrder],
      winnerId: this.winnerId,
      megaTotal: this.megaTotal,
    }
  }

  getPlayerById(id: string): Player | undefined {
    return this.players.find((p) => p.id === id)
  }

  isHost(id: string): boolean {
    return this.hostId === id
  }

  isFull(): boolean {
    return this.players.length >= this.settings.toJson().maxPlayers
  }

  isInLobby(): boolean {
    return this.status === GAME_STATUS.LOBBY
  }

  isPlaying(): boolean {
    return this.status === GAME_STATUS.PLAYING
  }

  isFinished(): boolean {
    return this.status === GAME_STATUS.FINISHED
  }

  addPlayer(player: Player): void {
    if (!this.isInLobby()) throw new GameError("game-started")
    if (this.isFull()) throw new GameError("game-full")
    this.players.push(player)
  }

  removePlayer(playerId: string): void {
    // Task 8 replaces this with elimination/forfeit handling during a game.
    if (!this.isInLobby()) throw new GameError("game-started")
    const index = this.players.findIndex((p) => p.id === playerId)
    if (index === -1) throw new GameError("player-not-found")
    this.players.splice(index, 1)
    if (this.hostId === playerId && this.players.length > 0) {
      const next = this.players[index % this.players.length] as Player
      this.hostId = next.id
    }
  }

  setAway(playerId: string, away: boolean): void {
    const player = this.getPlayerById(playerId)
    if (!player) throw new GameError("player-not-found")
    player.isAway = away
  }

  updateSettings(update: SettingsUpdate): void {
    if (!this.isInLobby()) throw new GameError("game-started")
    this.settings.update(update)
  }

  start(): void {
    if (!this.isInLobby()) throw new GameError("game-started")
    const n = this.players.length
    if (n < MIN_PLAYERS) throw new GameError("too-few-players")
    if (n > MAX_PLAYERS) throw new GameError("too-many-players")
    const first = this.players[pickIndex(n, this.rng)] as Player
    const { hands, reserve } = setUpTable(n, this.rng)
    this.players.forEach((p, i) => {
      p.hand = hands[i] as Card[]
      p.eliminated = false
    })
    this.reserve = reserve
    this.ashes = []
    this.pending = null
    this.log = []
    this.logSeq = 0
    this.peeks = {}
    this.eliminationOrder = []
    this.winnerId = null
    this.megaTotal = n - 1
    this.currentPlayerId = first.id
    this.turnsOwed = 1
    this.turnNumber = 1
    this.status = GAME_STATUS.PLAYING
  }

  backToLobby(): void {
    for (const p of this.players) {
      p.hand = []
      p.eliminated = false
    }
    this.reserve = []
    this.ashes = []
    this.pending = null
    this.log = []
    this.logSeq = 0
    this.peeks = {}
    this.eliminationOrder = []
    this.winnerId = null
    this.megaTotal = 0
    this.currentPlayerId = null
    this.turnsOwed = 1
    this.turnNumber = 1
    this.status = GAME_STATUS.LOBBY
  }
}
