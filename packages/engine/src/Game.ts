import type { GameAction } from "./actions.js"
import type { Card } from "./cards.js"
import {
  GAME_STATUS,
  type GameStatus,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "./constants.js"
import { closeWindow, counter, pass } from "./counter.js"
import { expireTribute, giveTribute, nothing, reorderTop } from "./effects.js"
import { GameError } from "./GameError.js"
import type { LogEntry } from "./log.js"
import { Player } from "./Player.js"
import type { Pending } from "./pending.js"
import { startPlay } from "./play.js"
import { type Clock, pickIndex, type Rng } from "./rng.js"
import { Settings, type SettingsUpdate } from "./Settings.js"
import { megaCount, setUpTable } from "./setup.js"
import { drawCard, eliminate, expireDefuse, placeMegaPetard } from "./turn.js"
import type { GameState, Peeks } from "./types.js"
import { buildView, type GameView } from "./view.js"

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
  rng: Rng
  clock: Clock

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
    const index = this.players.findIndex((p) => p.id === playerId)
    if (index === -1) throw new GameError("player-not-found")
    if (this.isInLobby()) {
      if (this.hostId === playerId) this.pickHost()
      this.players.splice(index, 1)
      return
    }
    // In game or finished the seat stays (marked left) so seat order and
    // history hold; backToLobby drops it.
    const leaver = this.players[index] as Player
    leaver.left = true
    if (this.isPlaying() && !leaver.eliminated) {
      eliminate(this, playerId, "left")
      this.settlePendingAfterLeave(playerId)
    }
    if (this.hostId === playerId) this.pickHost()
  }

  // Hands the host over to the first seat after it, in seat order, held by a
  // present human (one still in the game first, else an eliminated one, who
  // can still replay); failing that, to any human still seated, even away.
  // With no human left, the host stays.
  private pickHost(): void {
    const index = this.players.findIndex((p) => p.id === this.hostId)
    const humans = [
      ...this.players.slice(index + 1),
      ...this.players.slice(0, index + 1),
    ].filter((p) => p.id !== this.hostId && !p.isBot && !p.left)
    const present = humans.filter((p) => !p.isAway)
    const next = present.find((p) => !p.eliminated) ?? present[0] ?? humans[0]
    if (next) this.hostId = next.id
  }

  // The current player's departure is settled by eliminate (turn passes and
  // the pending action is cleared); only awaited bystanders remain here.
  private settlePendingAfterLeave(playerId: string): void {
    const pending = this.pending
    if (!pending) return
    if (pending.type === "tribute" && pending.from === playerId) {
      this.pending = null
      nothing(this, playerId, pending.to)
      return
    }
    if (pending.type === "counter-window") {
      pending.eligible = pending.eligible.filter((id) => id !== playerId)
      pending.passed = pending.passed.filter((id) => id !== playerId)
      if (pending.eligible.every((id) => pending.passed.includes(id))) {
        closeWindow(this)
      }
    }
  }

  toView(viewerId: string): GameView {
    return buildView(this, viewerId)
  }

  setAway(playerId: string, away: boolean): void {
    const player = this.getPlayerById(playerId)
    if (!player) throw new GameError("player-not-found")
    player.isAway = away
    // Coming back does not take the host back.
    if (away && this.hostId === playerId) this.pickHost()
  }

  updateSettings(update: SettingsUpdate): void {
    if (!this.isInLobby()) throw new GameError("game-started")
    const { maxPlayers } = update
    // Never below the players already seated.
    this.settings.update(
      maxPlayers === undefined
        ? update
        : { ...update, maxPlayers: Math.max(maxPlayers, this.players.length) },
    )
  }

  start(): void {
    if (!this.isInLobby()) throw new GameError("game-started")
    const n = this.players.length
    if (n < MIN_PLAYERS) throw new GameError("too-few-players")
    if (n > MAX_PLAYERS) throw new GameError("too-many-players")
    const first = this.players[pickIndex(n, this.rng)] as Player
    const { deckMode } = this.settings.toJson()
    const { hands, reserve } = setUpTable(n, this.rng, deckMode)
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
    this.megaTotal = megaCount(n, deckMode)
    this.currentPlayerId = first.id
    this.turnsOwed = 1
    this.turnNumber = 1
    this.status = GAME_STATUS.PLAYING
  }

  apply(playerId: string, action: GameAction): void {
    if (!this.isPlaying()) throw new GameError("not-playing")
    const pending = this.pending
    if (pending?.type === "defuse") {
      if (playerId !== pending.playerId) throw new GameError("not-your-turn")
      if (action.type !== "place") throw new GameError("invalid-turn-state")
      placeMegaPetard(this, action.position)
      return
    }
    if (pending?.type === "reorder") {
      if (playerId !== pending.playerId) throw new GameError("not-your-turn")
      if (action.type !== "reorder") throw new GameError("invalid-turn-state")
      reorderTop(this, playerId, action.order)
      return
    }
    if (pending?.type === "tribute") {
      if (playerId !== pending.from) throw new GameError("not-eligible")
      if (action.type !== "give") throw new GameError("invalid-turn-state")
      giveTribute(this, playerId, action.cardId)
      return
    }
    switch (action.type) {
      case "draw":
        if (playerId !== this.currentPlayerId)
          throw new GameError("not-your-turn")
        if (pending) throw new GameError("invalid-turn-state")
        drawCard(this, "top")
        return
      case "play":
        startPlay(this, playerId, action)
        return
      case "counter":
        counter(this, playerId, action.cardId)
        return
      case "pass":
        pass(this, playerId)
        return
      default:
        // give / reorder without a matching pending action.
        throw new GameError("invalid-turn-state")
    }
  }

  expire(): void {
    if (!this.isPlaying()) throw new GameError("not-playing")
    const pending = this.pending
    if (!pending || pending.type === "reorder") {
      throw new GameError("invalid-turn-state")
    }
    if (
      pending.type !== "counter-window" &&
      pending.type !== "defuse" &&
      pending.type !== "tribute"
    ) {
      throw new GameError("invalid-turn-state")
    }
    if (pending.endsAt > this.clock())
      throw new GameError("deadline-not-reached")
    if (pending.type === "defuse") {
      expireDefuse(this)
      return
    }
    if (pending.type === "counter-window") {
      closeWindow(this)
      return
    }
    expireTribute(this)
  }

  getPlayersToAct(): string[] {
    const pending = this.pending
    if (pending) {
      switch (pending.type) {
        case "counter-window":
          return pending.eligible.filter((id) => !pending.passed.includes(id))
        case "tribute":
          return [pending.from]
        case "defuse":
        case "reorder":
          return [pending.playerId]
      }
    }
    return this.isPlaying() && this.currentPlayerId
      ? [this.currentPlayerId]
      : []
  }

  backToLobby(): void {
    if (!this.isFinished()) throw new GameError("invalid-turn-state")
    this.players = this.players.filter((p) => !p.left)
    const host = this.players.find((p) => p.id === this.hostId)
    if (!host && this.players[0]) this.hostId = this.players[0].id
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
