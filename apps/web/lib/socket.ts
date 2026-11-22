import type {
  Ack,
  ClientToServerEvents,
  RoomState,
  ServerToClientEvents,
} from "@boom/protocol"
import { io, type Socket } from "socket.io-client"
import { ConnectionError } from "./connection/types"
import type { Profile } from "./profile"
import { defaultStorage, readJson, writeJson } from "./storage"

export type TypedClientSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>
/** "lost": reconnected, but the game or seat we were in is gone. */
export type ConnectionStatus = "online" | "reconnecting" | "lost"

export const TOKEN_KEY = "boom:token"
const DEFAULT_URL = "http://localhost:3001"
const ACK_TIMEOUT_MS = 10_000

/** A socket plus what must outlive a single game connection. */
export type Client = {
  socket: TypedClientSocket
  storage: Storage | null
  /** Latest state received, kept so a late subscriber still sees it. */
  state: RoomState | null
  status: ConnectionStatus
  profile: Profile | null
  /** The seat this client must find again after a reconnect. */
  expect: { code: string; playerId: string } | null
  /** Joins started so far: only the latest one's connection owns the seat. */
  joins: number
  setStatus: (status: ConnectionStatus) => void
  stateListeners: Set<(state: RoomState) => void>
  statusListeners: Set<(status: ConnectionStatus) => void>
}

export function createClient(
  url: string,
  storage: Storage | null = defaultStorage(),
): Client {
  const socket: TypedClientSocket = io(url)
  const client: Client = {
    socket,
    storage,
    state: null,
    status: "online",
    profile: null,
    expect: null,
    joins: 0,
    setStatus: (status) => {
      if (client.status === status) return
      client.status = status
      for (const listener of [...client.statusListeners]) listener(status)
    },
    stateListeners: new Set(),
    statusListeners: new Set(),
  }

  // Every (re)connection after a drop: the server forgot the socket's session,
  // so hello again, then take back the seat we were in (hello alone does not).
  let dropped = false
  const restore = async () => {
    const { profile, expect } = client
    try {
      const session = profile ? await hello(client, profile) : null
      // The game page was left while hello was in flight.
      if (client.expect !== expect) return client.setStatus("online")
      if (expect) {
        if (
          session?.playerId !== expect.playerId ||
          session.gameCode !== expect.code
        ) {
          return client.setStatus("lost")
        }
        await call(client, (ack) =>
          client.socket.emit("game:join", { code: expect.code }, ack),
        )
      }
      client.setStatus("online")
    } catch {
      client.setStatus(expect ? "lost" : "online")
    }
  }

  socket.on("game:state", (state) => {
    client.state = state
    for (const listener of [...client.stateListeners]) listener(state)
  })
  socket.on("disconnect", (reason) => {
    if (reason === "io client disconnect") return
    dropped = true
    client.setStatus("reconnecting")
    // Socket.IO does not retry after a server-side disconnect.
    if (reason === "io server disconnect") socket.connect()
  })
  socket.on("connect_error", () => client.setStatus("reconnecting"))
  socket.on("connect", () => {
    if (dropped) {
      dropped = false
      return void restore()
    }
    // The first connection, after failed attempts: what was emitted meanwhile
    // (a hello) was buffered and goes out now, so no restore here: a second
    // hello, sent before the first one's token is stored, would open a
    // second session.
    client.setStatus("online")
  })
  return client
}

let shared: Client | null = null

/** The browser-wide client: one socket for the whole tab. */
export function defaultClient(): Client {
  shared ??= createClient(process.env.NEXT_PUBLIC_SERVER_URL ?? DEFAULT_URL)
  return shared
}

/** Emits an event and resolves with its ack data; rejects with a ConnectionError. */
export function call<T = void>(
  client: Client,
  send: (ack: Ack<T>) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("ack timeout")),
      ACK_TIMEOUT_MS,
    )
    send((res) => {
      clearTimeout(timer)
      if (res.ok) resolve(res.data)
      else reject(new ConnectionError(res.code))
    })
  })
}

const parseToken = (value: unknown) =>
  typeof value === "string" ? value : null

async function hello(client: Client, profile: Profile) {
  const token = readJson(TOKEN_KEY, parseToken, client.storage) ?? undefined
  const session = await call<{
    token: string
    playerId: string
    gameCode: string | null
  }>(client, (ack) =>
    client.socket.emit("session:hello", { token, ...profile }, ack),
  )
  writeJson(TOKEN_KEY, session.token, client.storage)
  return session
}

/** Identifies this tab to the server (reusing the stored token). */
export function ensureSession(
  profile: Profile,
  client: Client = defaultClient(),
): Promise<{ playerId: string; gameCode: string | null }> {
  client.profile = profile
  return hello(client, profile)
}
