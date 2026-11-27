import { BOT_DELAY_MS } from "@boom/engine"
import type { Ack } from "@boom/protocol"
import { helloSchema } from "@boom/protocol"
import { serve } from "@hono/node-server"
import { Hono } from "hono"
import { Server } from "socket.io"
import type { z } from "zod"
import { gameRoutes, type Route, scheduleAbsence } from "./handlers/game.js"
import { lobbyRoutes } from "./handlers/lobby.js"
import { allow, forget } from "./rateLimit.js"
import { playerChannel, type RoomDeps, type TypedServer } from "./room.js"
import { Sessions } from "./sessions.js"
import { MemoryGameStore } from "./store.js"
import { handle } from "./validate.js"

export type ServerTiming = {
  botDelayMs: [number, number]
  awayAfterMs: number
  emptyGameTtlMs: number
}

export const DEFAULT_SERVER_TIMING: ServerTiming = {
  botDelayMs: BOT_DELAY_MS,
  awayAfterMs: 60_000,
  emptyGameTtlMs: 300_000,
}

// Rooms the server holds at most: game:create fails with server-full beyond.
export const MAX_ROOMS = 500

export async function createServer(o: {
  port: number
  /** Allowed web origin; several can be given separated by commas. */
  webOrigin: string
  timing?: Partial<ServerTiming>
  maxRooms?: number
  /** Socket.IO heartbeat (ms); defaults to Socket.IO's own. */
  heartbeat?: { pingInterval: number; pingTimeout: number }
}): Promise<{ url: string; close(): Promise<void> }> {
  const timing = { ...DEFAULT_SERVER_TIMING, ...o.timing }
  const sessions = new Sessions()
  const store = new MemoryGameStore()

  const origins = o.webOrigin
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean)

  const app = new Hono()
  app.get("/health", (c) => c.json({ ok: true }))

  const httpServer = await new Promise<ReturnType<typeof serve>>((resolve) => {
    const server = serve({ fetch: app.fetch, port: o.port }, () =>
      resolve(server),
    )
  })

  const io: TypedServer = new Server(httpServer, {
    ...o.heartbeat,
    cors: { origin: origins },
    // Every legitimate packet is tiny: larger ones close the connection.
    maxHttpBufferSize: 16_000,
    // CORS does not cover the websocket upgrade: check Origin ourselves.
    // No Origin header (node clients, tests) is allowed.
    allowRequest: (req, callback) => {
      const origin = req.headers.origin
      callback(null, !origin || origins.includes(origin))
    },
  })

  const deps: RoomDeps = {
    io,
    store,
    sessions,
    timing,
    maxRooms: o.maxRooms ?? MAX_ROOMS,
  }
  // Set by close(): the disconnects io.close() fires must not arm timers.
  let closing = false

  io.on("connection", (socket) => {
    // Single entry point for every event: the ack is the last argument and the
    // payload (if any) the first, whatever the client sent. Packets are never
    // passed on to socket.on; they are dispatched through `routes`.
    // session:hello only identifies the socket: its seat is taken back
    // explicitly with game:join, from the game page.
    const routes: Record<string, Route> = {
      "session:hello": {
        schema: helloSchema,
        fn: (hello: z.infer<typeof helloSchema>) => {
          const session = sessions.hello(hello)
          const previous = socket.data.session
          if (previous && previous !== session) {
            previous.sockets.delete(socket.id)
            if (previous.gameCode) {
              io.in(socket.id).socketsLeave(
                playerChannel(previous.gameCode, previous.playerId),
              )
            }
            if (previous.sockets.size === 0) scheduleAbsence(previous, deps)
          }
          session.sockets.add(socket.id)
          socket.data.session = session
          return {
            token: session.token,
            playerId: session.playerId,
            gameCode: session.gameCode,
          }
        },
      },
    }

    socket.use(([event, ...args]) => {
      // Every packet counts toward the limit, even one without an ack.
      const allowed = allow(socket.id, Date.now())
      const ack = args.at(-1)
      if (typeof ack !== "function") return
      const reply = ack as Ack<unknown>
      const available = socket.data.session
        ? {
            ...routes,
            ...lobbyRoutes(socket.id, deps),
            ...gameRoutes(socket.data.session, deps),
          }
        : routes
      const route = Object.hasOwn(available, event)
        ? available[event]
        : undefined
      if (!allowed) {
        reply({ ok: false, code: "rate-limited" })
      } else if (event !== "session:hello" && !socket.data.session) {
        reply({ ok: false, code: "session-required" })
      } else if (!route) {
        reply({ ok: false, code: "invalid-payload" })
      } else {
        handle(
          route.schema,
          route.fn,
          reply,
          args.length > 1 ? args[0] : undefined,
        )
      }
    })

    socket.on("disconnect", () => {
      forget(socket.id)
      const session = socket.data.session
      if (!session || closing) return
      session.sockets.delete(socket.id)
      if (session.sockets.size === 0) scheduleAbsence(session, deps)
    })
  })

  const address = httpServer.address()
  const port = typeof address === "object" && address ? address.port : o.port
  return {
    url: `http://localhost:${port}`,
    close: async () => {
      closing = true
      for (const room of store.all()) room.dispose()
      for (const session of sessions.all()) clearTimeout(session.awayTimer)
      await io.close()
    },
  }
}
