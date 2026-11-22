import type { GameAction, SettingsUpdate } from "@boom/engine"
import { Game, GameDriver, Player, Settings } from "@boom/engine"
import {
  BOT_NAMES,
  type ClientToServerEvents,
  randomAvatar,
  type ServerToClientEvents,
} from "@boom/protocol"
import type { Server } from "socket.io"
import type { ServerTiming } from "./app.js"
import { notifyLobby } from "./handlers/lobby.js"
import { cryptoRng, nodeTimers } from "./random.js"
import type { Session, Sessions } from "./sessions.js"
import type { GameStore } from "./store.js"
import { RoomError } from "./validate.js"

export type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  { session?: Session }
>

export type RoomDeps = {
  io: TypedServer
  store: GameStore
  sessions: Sessions
  timing: ServerTiming
  maxRooms: number
}

// The channel carrying one player's view of a game.
export const playerChannel = (code: string, playerId: string) =>
  `game:${code}:${playerId}`

export class Room {
  readonly game: Game
  private readonly d: RoomDeps
  private readonly driver: GameDriver
  private emptyTimer: NodeJS.Timeout | undefined
  private disposed = false
  private botCount = 0
  private wasListed = false

  constructor(
    p: { code: string; host: Session; settings: SettingsUpdate },
    d: RoomDeps,
  ) {
    this.d = d
    const settings = new Settings()
    settings.update(p.settings)
    this.game = new Game({
      code: p.code,
      hostId: p.host.playerId,
      settings,
      rng: cryptoRng,
      // The driver's clock: engine deadlines and driver timers agree.
      clock: nodeTimers.now,
    })
    this.driver = new GameDriver(this, {
      timers: nodeTimers,
      botDelayMs: d.timing.botDelayMs,
      rng: cryptoRng,
    })
    this.join(p.host)
  }

  // Public, still waiting in the lobby and with a free seat.
  isListed() {
    const { game } = this
    return (
      game.settings.toJson().visibility === "public" &&
      game.isInLobby() &&
      !game.isFull()
    )
  }

  private get io() {
    return this.d.io
  }

  get code() {
    return this.game.code
  }

  // Seats the session (or gives it its seat back) and subscribes its sockets
  // to its own view of the game.
  join(session: Session) {
    const seat = this.game.getPlayerById(session.playerId)
    // A seat left after the game ended is dropped at the next replay.
    if (seat?.left) throw new RoomError("game-started")
    if (seat) {
      this.game.setAway(session.playerId, false)
    } else {
      this.game.addPlayer(
        new Player({
          id: session.playerId,
          name: session.name,
          avatar: session.avatar,
          isBot: false,
        }),
      )
    }
    // Only now is the seat secured: a failed join leaves an absence under
    // way untouched.
    clearTimeout(session.awayTimer)
    session.awayTimer = undefined
    session.gameCode = this.code
    const channel = playerChannel(this.code, session.playerId)
    for (const id of session.sockets) this.io.in(id).socketsJoin(channel)
    this.broadcast()
  }

  // In a running game the seat is kept and a bot plays it, so a player who
  // left by mistake can come back with game:join. The session keeps the room
  // (the home page can offer to go back), and the room still closes once no
  // human is connected for emptyGameTtlMs. In the lobby or after the game,
  // the seat goes.
  leave(session: Session) {
    if (this.game.isPlaying()) {
      this.game.setAway(session.playerId, true)
    } else {
      this.game.removePlayer(session.playerId)
      if (session.gameCode === this.code) session.gameCode = null
    }
    this.unsubscribe(session)
    this.broadcast()
  }

  // The session's sockets stop receiving this room's states.
  unsubscribe(session: Session) {
    const channel = playerChannel(this.code, session.playerId)
    for (const id of session.sockets) this.io.in(id).socketsLeave(channel)
  }

  // A human gone for good from a running game: a bot plays in their place.
  setAway(playerId: string) {
    this.game.setAway(playerId, true)
    this.broadcast()
  }

  // Also the driver's way to play for bots and absent players.
  act(playerId: string, action: GameAction) {
    this.game.apply(playerId, action)
    this.broadcast()
  }

  // The driver's way to fire an engine deadline. A GameError from the engine
  // (deadline-not-reached) propagates to it before anything is broadcast.
  expire() {
    this.game.expire()
    this.broadcast()
  }

  updateSettings(playerId: string, settings: SettingsUpdate) {
    this.assertHost(playerId)
    this.game.updateSettings(settings)
    this.broadcast()
  }

  addBot(playerId: string) {
    this.assertHost(playerId)
    this.botCount++
    const taken = new Set(this.game.players.map((p) => p.name))
    const name = BOT_NAMES.find((n) => !taken.has(n)) ?? `Bot ${this.botCount}`
    this.game.addPlayer(
      new Player({
        id: `bot-${this.botCount}`,
        name,
        avatar: randomAvatar(
          this.game.players.map((p) => p.avatar),
          cryptoRng,
        ),
        isBot: true,
      }),
    )
    this.broadcast()
  }

  removeBot(playerId: string, botId: string) {
    this.assertHost(playerId)
    if (!this.game.isInLobby()) throw new RoomError("game-started")
    if (!this.game.getPlayerById(botId)?.isBot) {
      throw new RoomError("player-not-found")
    }
    this.game.removePlayer(botId)
    this.broadcast()
  }

  start(playerId: string) {
    this.assertHost(playerId)
    this.game.start()
    this.broadcast()
  }

  // Back to the lobby for another game. Humans who are away are not waited
  // for: their seat goes and their session lets go of the room.
  replay(playerId: string) {
    this.assertHost(playerId)
    const away = this.game.players.filter((p) => !p.isBot && p.isAway)
    this.game.backToLobby()
    for (const player of away) {
      if (this.game.getPlayerById(player.id)) this.game.removePlayer(player.id)
      this.release(player.id)
    }
    this.broadcast()
  }

  // Every state change goes through here: the driver schedules bot moves and
  // the turn timer before each player is sent their own view (with its
  // turnEndsAt).
  broadcast() {
    if (this.disposed) return
    this.driver.schedule()
    const { turnEndsAt } = this.driver
    // The room's clock, the one turnEndsAt and the engine deadlines read.
    const serverNow = nodeTimers.now()
    for (const player of this.game.players) {
      if (player.isBot) continue
      this.io.to(playerChannel(this.code, player.id)).emit("game:state", {
        game: this.game.toView(player.id),
        turnEndsAt,
        serverNow,
      })
    }
    this.checkPresence()
    // The lobby list changes while the room is listed, and once when it stops.
    const listed = this.isListed()
    // A room not yet in the store is announced by whoever stores it.
    const stored = this.d.store.get(this.code) === this
    if (stored && (listed || this.wasListed)) notifyLobby(this.d)
    this.wasListed = listed
  }

  // Humans whose session still belongs to this room (present or away).
  private seatedHumans() {
    return this.game.players.filter((player) => {
      const session = this.d.sessions.byPlayerId(player.id)
      return !player.isBot && session?.gameCode === this.code
    })
  }

  hasHumanSeats() {
    return this.seatedHumans().length > 0
  }

  // Seated humans playing their own seat with a socket still open, and no
  // absence under way (a socket on another page does not count).
  connectedHumanCount() {
    return this.connectedHumans().length
  }

  private connectedHumans() {
    return this.seatedHumans().filter((player) => {
      const session = this.d.sessions.byPlayerId(player.id)
      return !player.isAway && session?.sockets.size && !session.awayTimer
    })
  }

  // A room nobody is connected to is closed after emptyGameTtlMs.
  checkPresence() {
    if (this.disposed) return
    if (this.connectedHumanCount() > 0) {
      clearTimeout(this.emptyTimer)
      this.emptyTimer = undefined
    } else if (!this.emptyTimer) {
      this.emptyTimer = setTimeout(
        () => this.close(),
        this.d.timing.emptyGameTtlMs,
      )
    }
  }

  // Deletes the room and releases the sessions seated in it.
  close() {
    this.dispose()
    this.d.store.delete(this.code)
    notifyLobby(this.d)
    for (const player of this.game.players) this.release(player.id)
  }

  // Terminal: a disposed room never broadcasts, plays or arms a timer again.
  dispose() {
    this.disposed = true
    clearTimeout(this.emptyTimer)
    this.emptyTimer = undefined
    this.driver.dispose()
  }

  // The session of a player who no longer sits here stops receiving the room
  // and forgets it; one without a socket is forgotten entirely.
  private release(playerId: string) {
    const session = this.d.sessions.byPlayerId(playerId)
    if (!session) return
    this.unsubscribe(session)
    if (session.gameCode !== this.code) return
    session.gameCode = null
    if (session.sockets.size === 0) this.d.sessions.delete(session)
  }

  private assertHost(playerId: string) {
    if (!this.game.isHost(playerId)) throw new RoomError("not-host")
  }
}
