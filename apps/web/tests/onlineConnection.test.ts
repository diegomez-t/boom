import { createServer as createHttpServer } from "node:http"
import type { PublicGameSummary, RoomState } from "@boom/protocol"
import { createServer } from "@boom/server"
import { Server } from "socket.io"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createOnlineGame,
  joinOnlineGame,
  onConnectionStatus,
  watchLobby,
} from "../lib/connection/online"
import { ConnectionError } from "../lib/connection/types"
import { type Client, createClient, ensureSession } from "../lib/socket"

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  }
}

let server: Awaited<ReturnType<typeof createServer>>
const clients: Client[] = []

const newClient = () => {
  const client = createClient(server.url, memoryStorage())
  clients.push(client)
  return client
}

async function until(cond: () => boolean, ms = 3000) {
  const end = Date.now() + ms
  while (!cond()) {
    if (Date.now() > end) throw new Error("timeout")
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

/** A port nothing listens on (until a test starts a server there). */
async function freePort() {
  const probe = createHttpServer()
  await new Promise<void>((resolve) => probe.listen(0, resolve))
  const address = probe.address()
  await new Promise((resolve) => probe.close(resolve))
  return typeof address === "object" && address ? address.port : 0
}

beforeAll(async () => {
  server = await createServer({ port: 0, webOrigin: "http://localhost:3000" })
})

afterAll(async () => {
  for (const client of clients) client.socket.close()
  await server.close()
})

describe("online connection", () => {
  it("createOnlineGame + joinOnlineGame from two profiles sees two players", async () => {
    const host = newClient()
    const guest = newClient()
    const code = await createOnlineGame(
      { name: "Ana", avatar: "face-01" },
      {},
      host,
    )
    const hostConn = await joinOnlineGame(
      { name: "Ana", avatar: "face-01" },
      code,
      host,
    )
    const guestConn = await joinOnlineGame(
      { name: "Bob", avatar: "face-02" },
      code,
      guest,
    )

    let seen: RoomState | undefined
    guestConn.subscribe((state) => {
      seen = state
    })
    await until(() => seen?.game.players.length === 2)

    expect(seen?.game.code).toBe(code)
    expect(seen?.game.players.map((p) => p.name).sort()).toEqual(["Ana", "Bob"])
    expect(seen?.game.hostId).toBe(hostConn.playerId)
    expect(guestConn.playerId).not.toBe(hostConn.playerId)
  })

  it("joinOnlineGame with unknown code rejects with game-not-found", async () => {
    const error = await joinOnlineGame(
      { name: "Cy", avatar: "face-03" },
      "ABCDEF",
      newClient(),
    ).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ConnectionError)
    expect((error as ConnectionError).code).toBe("game-not-found")
  })

  it("reloading with the stored token resumes the same seat", async () => {
    const first = newClient()
    const profile = { name: "Dee", avatar: "face-04" } as const
    const code = await createOnlineGame(profile, {}, first)
    const before = await joinOnlineGame(profile, code, first)

    const reloaded = createClient(server.url, first.storage)
    clients.push(reloaded)
    const after = await joinOnlineGame(profile, code, reloaded)

    expect(after.playerId).toBe(before.playerId)
  })

  it("reports reconnecting then online around a dropped socket", async () => {
    const client = newClient()
    await createOnlineGame({ name: "Eve", avatar: "face-05" }, {}, client)
    const statuses: string[] = []
    const off = onConnectionStatus((s) => statuses.push(s), client)

    client.socket.io.engine.close()
    await until(() => statuses.includes("reconnecting"))
    await until(() => statuses.at(-1) === "online")
    off()

    expect(statuses).toEqual(["online", "reconnecting", "online"])
  })

  it("reports lost when the game is gone after a reconnect", async () => {
    const first = await createServer({
      port: 0,
      webOrigin: "http://localhost:3000",
    })
    const port = new URL(first.url).port
    const client = createClient(first.url, memoryStorage())
    clients.push(client)
    const profile = { name: "Fay", avatar: "face-03" } as const
    const code = await createOnlineGame(profile, {}, client)
    await joinOnlineGame(profile, code, client)
    const statuses: string[] = []
    onConnectionStatus((s) => statuses.push(s), client)

    await first.close()
    const second = await createServer({
      port: Number(port),
      webOrigin: "http://localhost:3000",
    })
    try {
      await until(() => statuses.at(-1) === "lost", 8000)
    } finally {
      await second.close()
    }
    expect(statuses).toEqual(["online", "reconnecting", "lost"])
  }, 12_000)

  it("reconnects after a server-side disconnect", async () => {
    const http = createHttpServer()
    const io = new Server(http)
    let hellos = 0
    io.on("connection", (socket) => {
      socket.on("session:hello", (_p, ack) => {
        hellos++
        ack({ ok: true, data: { token: "t", playerId: "p", gameCode: null } })
        if (hellos === 1) setTimeout(() => socket.disconnect(true), 10)
      })
    })
    await new Promise<void>((resolve) => http.listen(0, resolve))
    const address = http.address()
    const port = typeof address === "object" && address ? address.port : 0

    const client = createClient(`http://localhost:${port}`, memoryStorage())
    clients.push(client)
    const statuses: string[] = []
    onConnectionStatus((s) => statuses.push(s), client)
    await ensureSession({ name: "Gus", avatar: "face-02" }, client)
    try {
      await until(() => hellos === 2 && statuses.at(-1) === "online")
    } finally {
      client.socket.close()
      await io.close()
    }
    expect(statuses).toEqual(["online", "reconnecting", "online"])
  })
})

describe("first connection", () => {
  it("reaches online once the server comes up after a failed first attempt", async () => {
    const port = await freePort()
    const client = createClient(`http://localhost:${port}`, memoryStorage())
    clients.push(client)
    const statuses: string[] = []
    onConnectionStatus((s) => statuses.push(s), client)
    const lists: PublicGameSummary[][] = []
    const stop = watchLobby(
      { name: "Hal", avatar: "face-06" },
      { onGames: (games) => lists.push(games), onError: () => undefined },
      client,
    )
    await until(() => statuses.includes("reconnecting"))

    const late = await createServer({
      port,
      webOrigin: "http://localhost:3000",
    })
    try {
      await until(() => statuses.at(-1) === "online" && lists.length > 0, 8000)
    } finally {
      stop()
      client.socket.close()
      await late.close()
    }
    expect(statuses).toEqual(["online", "reconnecting", "online"])
  }, 12_000)

  it("a hello sent before the first connection goes out once", async () => {
    const port = await freePort()
    const client = createClient(`http://localhost:${port}`, memoryStorage())
    clients.push(client)
    const statuses: string[] = []
    onConnectionStatus((s) => statuses.push(s), client)
    const session = ensureSession({ name: "Ivy", avatar: "face-01" }, client)
    await until(() => statuses.includes("reconnecting"))

    const http = createHttpServer()
    const io = new Server(http)
    let hellos = 0
    io.on("connection", (socket) => {
      socket.on("session:hello", (_p, ack) => {
        hellos++
        const n = hellos
        ack({
          ok: true,
          data: { token: `t${n}`, playerId: `p${n}`, gameCode: null },
        })
      })
    })
    await new Promise<void>((resolve) => http.listen(port, resolve))
    try {
      expect((await session).playerId).toBe("p1")
      await until(() => statuses.at(-1) === "online", 8000)
      await new Promise((resolve) => setTimeout(resolve, 150))
    } finally {
      client.socket.close()
      await io.close()
    }
    // A second hello without the token would open a second session.
    expect(hellos).toBe(1)
  }, 12_000)
})

describe("seat ownership", () => {
  let fast: Awaited<ReturnType<typeof createServer>>
  const ana = { name: "Ana", avatar: "face-01" } as const
  const bob = { name: "Bob", avatar: "face-02" } as const

  beforeAll(async () => {
    fast = await createServer({
      port: 0,
      webOrigin: "http://localhost:3000",
      timing: { awayAfterMs: 50, botDelayMs: [1, 2] },
    })
  })

  afterAll(async () => {
    await fast.close()
  })

  // Host and guest seated in a started game; `away` reads the host's view.
  async function started() {
    const host = createClient(fast.url, memoryStorage())
    const guest = createClient(fast.url, memoryStorage())
    clients.push(host, guest)
    const code = await createOnlineGame(ana, {}, host)
    const hostConn = await joinOnlineGame(ana, code, host)
    const guestConn = await joinOnlineGame(bob, code, guest)
    let seen: RoomState | undefined
    hostConn.subscribe((state) => {
      seen = state
    })
    await until(() => seen?.game.players.length === 2)
    await hostConn.start()
    const away = () =>
      seen?.game.players.find((p) => p.id === guestConn.playerId)?.isAway
    return { code, guest, guestConn, away }
  }

  it("reconnecting on the game page re-seats the player via game:join", async () => {
    const { guest, away } = await started()
    const statuses: string[] = []
    onConnectionStatus((s) => statuses.push(s), guest)

    guest.socket.io.engine.close()
    await until(() => away() === true)
    await until(() => statuses.at(-1) === "online" && away() === false, 8000)
    expect(statuses).toEqual(["online", "reconnecting", "online"])
  }, 12_000)

  it("leaving the game page lets the bot play; the link retakes the seat", async () => {
    const { code, guest, guestConn, away } = await started()

    guestConn.dispose()
    expect(guest.expect).toBeNull()
    await until(() => away() === true)

    const back = await joinOnlineGame(bob, code, guest)
    expect(back.playerId).toBe(guestConn.playerId)
    await until(() => away() === false)
  })

  it("leaving the page of a game shared only with bots keeps it for the link", async () => {
    const host = createClient(fast.url, memoryStorage())
    clients.push(host)
    const code = await createOnlineGame(ana, {}, host)
    const conn = await joinOnlineGame(ana, code, host)
    await conn.addBot()
    await conn.start()

    conn.dispose()
    await new Promise((resolve) => setTimeout(resolve, 100))

    const back = await joinOnlineGame(ana, code, host)
    expect(back.playerId).toBe(conn.playerId)
  })

  it("disposing a superseded connection keeps the seat", async () => {
    const { code, guest, away } = await started()
    const [first, second] = await Promise.all([
      joinOnlineGame(bob, code, guest),
      joinOnlineGame(bob, code, guest),
    ])

    first.dispose()
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(away()).toBe(false)
    expect(guest.expect).toEqual({ code, playerId: second.playerId })
  })
})
