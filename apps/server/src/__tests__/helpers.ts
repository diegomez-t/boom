import { Bot, type GameView } from "@boom/engine"
import type {
  ClientToServerEvents,
  RoomState,
  ServerToClientEvents,
} from "@boom/protocol"
import { io, type Socket } from "socket.io-client"
import { createServer, type ServerTiming } from "../app.js"

export type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>

export function startTestServer(
  timing?: Partial<ServerTiming>,
  heartbeat?: { pingInterval: number; pingTimeout: number },
) {
  return createServer({
    port: 0,
    webOrigin: "http://localhost:3000",
    timing,
    heartbeat,
  })
}

export function connect(url: string): TestSocket {
  return io(url, { transports: ["websocket"], forceNew: true })
}

export function emitAck(socket: TestSocket, event: string, payload?: unknown) {
  // biome-ignore lint/suspicious/noExplicitAny: ack payloads are asserted per test
  return new Promise<any>((resolve) => {
    const args = payload === undefined ? [] : [payload]
    // biome-ignore lint/suspicious/noExplicitAny: event name is dynamic
    ;(socket as any).emit(event, ...args, resolve)
  })
}

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

export async function until(cond: () => boolean, ms = 5000) {
  const end = Date.now() + ms
  while (!cond()) {
    if (Date.now() > end) throw new Error("timeout")
    await sleep(5)
  }
}

// Gap between two actions of one driven socket: at most 12.5 events per
// second, which leaves room under the server's 20/s for a few setup emits.
const DRIVE_GAP_MS = 80

// Makes each client play with a Bot reading its own game:state. A client
// decides on the latest state it received and sends at most one action per
// state. An action can lose a race (a window closing, say): its error is
// ignored, the state that won the race is already on its way. Returns a
// function that stops the driving.
export function drive(clients: { socket: TestSocket; playerId: string }[]) {
  let running = true
  const stops = clients.map(({ socket }) => {
    const bot = new Bot()
    let latest: GameView | null = null
    let answered: GameView | null = null
    let busy = false
    let nextAt = 0
    const pump = async () => {
      if (busy) return
      busy = true
      try {
        while (running && latest && latest !== answered) {
          const wait = nextAt - Date.now()
          if (wait > 0) {
            await sleep(wait)
            continue
          }
          const view = latest
          answered = view
          const action = bot.decide(view)
          if (!action) continue
          nextAt = Date.now() + DRIVE_GAP_MS
          await emitAck(socket, "game:action", { action })
        }
      } finally {
        // A failed pump never blocks the next state.
        busy = false
      }
    }
    const onState = ({ game }: RoomState) => {
      latest = game
      // A view the bot cannot decide on is skipped like a lost race: the
      // next state retries.
      pump().catch(() => {})
    }
    socket.on("game:state", onState)
    return () => socket.off("game:state", onState)
  })
  return () => {
    running = false
    for (const stop of stops) stop()
  }
}
