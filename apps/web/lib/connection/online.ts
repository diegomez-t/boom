import type { GameAction, SettingsUpdate } from "@boom/engine"
import type { Ack, PublicGameSummary, RoomState } from "@boom/protocol"
import type { Profile } from "../profile"
import {
  type Client,
  type ConnectionStatus,
  call,
  defaultClient,
  ensureSession,
} from "../socket"
import type { GameConnection } from "./types"

class OnlineConnection implements GameConnection {
  constructor(
    readonly playerId: string,
    private readonly code: string,
    private readonly client: Client,
    /** Which join created it: a later join supersedes it. */
    private readonly join: number,
  ) {}

  subscribe(listener: (state: RoomState) => void) {
    const { client, code } = this
    // The client keeps states of any game: only this one's are ours.
    const forward = (state: RoomState) => {
      if (state.game.code === code) listener(state)
    }
    if (client.state) forward(client.state)
    client.stateListeners.add(forward)
    return () => void client.stateListeners.delete(forward)
  }

  act(action: GameAction) {
    return this.send((ack) =>
      this.client.socket.emit("game:action", { action }, ack),
    )
  }

  updateSettings(settings: SettingsUpdate) {
    return this.send((ack) =>
      this.client.socket.emit("game:settings", { settings }, ack),
    )
  }

  addBot() {
    return this.send((ack) => this.client.socket.emit("game:bot:add", ack))
  }

  removeBot(botId: string) {
    return this.send((ack) =>
      this.client.socket.emit("game:bot:remove", { botId }, ack),
    )
  }

  start() {
    return this.send((ack) => this.client.socket.emit("game:start", ack))
  }

  replay() {
    return this.send((ack) => this.client.socket.emit("game:replay", ack))
  }

  /** Gives the seat up for good. */
  async leave() {
    await this.quit("game:leave")
  }

  /**
   * Leaving the game page only steps away: the seat is kept, a bot plays it
   * after a while, and the link takes it back. A connection superseded by a
   * newer join (or already left) owns nothing.
   */
  dispose() {
    if (this.join !== this.client.joins || !this.client.expect) return
    void this.quit("game:away")
  }

  /** Quitting must always succeed from the player's point of view. */
  private async quit(event: "game:leave" | "game:away") {
    this.client.state = null
    this.client.expect = null
    await this.send((ack) => this.client.socket.emit(event, ack)).catch(
      () => undefined,
    )
  }

  private send(emit: (ack: Ack) => void) {
    return call<void>(this.client, emit)
  }
}

export async function createOnlineGame(
  profile: Profile,
  settings: SettingsUpdate,
  client: Client = defaultClient(),
): Promise<string> {
  await ensureSession(profile, client)
  const { code } = await call<{ code: string }>(client, (ack) =>
    client.socket.emit("game:create", { settings }, ack),
  )
  return code
}

/** Joins (or resumes) a game; rejects with a ConnectionError if impossible. */
export async function joinOnlineGame(
  profile: Profile,
  code: string,
  client: Client = defaultClient(),
): Promise<GameConnection> {
  const join = ++client.joins
  client.expect = null
  client.setStatus("online")
  const { playerId } = await ensureSession(profile, client)
  await call(client, (ack) => client.socket.emit("game:join", { code }, ack))
  client.expect = { code: code.toUpperCase(), playerId }
  return new OnlineConnection(playerId, code.toUpperCase(), client, join)
}

export function onConnectionStatus(
  listener: (status: ConnectionStatus) => void,
  client: Client = defaultClient(),
): () => void {
  client.statusListeners.add(listener)
  listener(client.status)
  return () => void client.statusListeners.delete(listener)
}

/**
 * Follows the public games list until the returned function is called.
 * Single path: watches once the client is online, and again after every
 * reconnection once the client's own re-hello is done.
 */
export function watchLobby(
  profile: Profile,
  handlers: {
    onGames: (games: PublicGameSummary[]) => void
    onError: (error: unknown) => void
  },
  client: Client = defaultClient(),
): () => void {
  const { socket } = client
  let stopped = false
  let started = false
  const fail = (error: unknown) => {
    if (!stopped) handlers.onError(error)
  }
  const watch = () =>
    call(client, (ack) => socket.emit("lobby:watch", ack)).then(() => {
      // Stopped while the ack was in flight: undo the join.
      if (stopped) socket.emit("lobby:unwatch", () => undefined)
    }, fail)
  const onStatus = (status: ConnectionStatus) => {
    if (stopped || status !== "online") return
    if (started) return void watch()
    started = true
    ensureSession(profile, client).then(() => {
      if (!stopped) return watch()
    }, fail)
  }
  socket.on("lobby:games", handlers.onGames)
  const off = onConnectionStatus(onStatus, client)
  return () => {
    stopped = true
    off()
    socket.off("lobby:games", handlers.onGames)
    socket.emit("lobby:unwatch", () => undefined)
  }
}
