import type { PublicGameSummary } from "@boom/protocol"
import { afterEach, describe, expect, it } from "vitest"
import {
  connect,
  emitAck,
  sleep,
  startTestServer,
  type TestSocket,
  until,
} from "./helpers.js"

let server: Awaited<ReturnType<typeof startTestServer>>
const sockets: TestSocket[] = []

async function client(name: string) {
  const socket = connect(server.url)
  sockets.push(socket)
  await emitAck(socket, "session:hello", { name, avatar: "face-01" })
  return socket
}

// A watcher records every list pushed to it.
async function watcher() {
  const socket = await client("Watcher")
  const lists: PublicGameSummary[][] = []
  socket.on("lobby:games", (games) => lists.push(games))
  await emitAck(socket, "lobby:watch")
  return { socket, lists, last: () => lists[lists.length - 1] }
}

const create = async (
  host: TestSocket,
  settings: Record<string, unknown> = {},
) => (await emitAck(host, "game:create", { settings })).data.code as string

afterEach(async () => {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

describe("lobby", () => {
  it("public game in LOBBY appears in lobby:games for watchers", async () => {
    server = await startTestServer()
    const w = await watcher()
    await until(() => w.lists.length > 0)
    expect(w.last()).toEqual([])
    const host = await client("Ana")
    const code = await create(host, {
      visibility: "public",
      maxPlayers: 4,
      turnDuration: 30,
    })
    await until(() => w.last()?.length === 1)
    expect(w.last()[0]).toEqual({
      code,
      hostName: "Ana",
      hostAvatar: "face-01",
      players: 1,
      maxPlayers: 4,
      turnDuration: 30,
    })
  })

  it("private game never appears", async () => {
    server = await startTestServer()
    const w = await watcher()
    const host = await client("Ana")
    await create(host, { visibility: "private" })
    await emitAck(host, "game:bot:add")
    await sleep(100)
    expect(w.lists.every((l) => l.length === 0)).toBe(true)
  })

  it("game disappears from the list when it starts", async () => {
    server = await startTestServer({ botDelayMs: [60_000, 60_000] })
    const w = await watcher()
    const host = await client("Ana")
    await create(host, { visibility: "public" })
    await until(() => w.last()?.length === 1)
    await emitAck(host, "game:bot:add")
    await until(() => w.last()?.[0]?.players === 2)
    await emitAck(host, "game:start")
    await until(() => w.last()?.length === 0)
  })

  it("switching visibility to public adds it", async () => {
    server = await startTestServer()
    const w = await watcher()
    const host = await client("Ana")
    await create(host, { visibility: "private" })
    await emitAck(host, "game:settings", { settings: { visibility: "public" } })
    await until(() => w.last()?.length === 1)
    await emitAck(host, "game:settings", {
      settings: { visibility: "private" },
    })
    await until(() => w.last()?.length === 0)
  })

  it("full public game is not listed", async () => {
    server = await startTestServer()
    const w = await watcher()
    const host = await client("Ana")
    await create(host, { visibility: "public", maxPlayers: 2 })
    await until(() => w.last()?.length === 1)
    await emitAck(host, "game:bot:add")
    await until(() => w.last()?.length === 0)
  })

  it("watching returns the current list at once; unwatch stops pushes", async () => {
    server = await startTestServer()
    const host = await client("Ana")
    const code = await create(host, { visibility: "public" })
    const w = await watcher()
    await until(() => w.lists.length > 0)
    expect(w.last().map((g) => g.code)).toEqual([code])
    await emitAck(w.socket, "lobby:unwatch")
    const count = w.lists.length
    await emitAck(host, "game:settings", {
      settings: { visibility: "private" },
    })
    await sleep(100)
    expect(w.lists.length).toBe(count)
  })

  it("closed game disappears from the list", async () => {
    server = await startTestServer()
    const w = await watcher()
    const host = await client("Ana")
    await create(host, { visibility: "public" })
    await until(() => w.last()?.length === 1)
    await emitAck(host, "game:leave")
    await until(() => w.last()?.length === 0)
  })

  it("creating a public game pushes the list exactly once", async () => {
    server = await startTestServer()
    const w = await watcher()
    await until(() => w.lists.length > 0)
    const before = w.lists.length
    const host = await client("Ana")
    await create(host, { visibility: "public" })
    await sleep(150)
    expect(w.lists.length).toBe(before + 1)
  })
})
