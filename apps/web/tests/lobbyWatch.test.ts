import type { PublicGameSummary } from "@boom/protocol"
import { createServer } from "@boom/server"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createOnlineGame, watchLobby } from "../lib/connection/online"
import { type Client, createClient } from "../lib/socket"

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

async function until(cond: () => boolean, ms = 3000) {
  const end = Date.now() + ms
  while (!cond()) {
    if (Date.now() > end) throw new Error("timeout")
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

beforeAll(async () => {
  server = await createServer({ port: 0, webOrigin: "http://localhost:3000" })
})

afterAll(async () => {
  for (const client of clients) client.socket.close()
  await server.close()
})

describe("watchLobby", () => {
  it("receives public games and stops after unwatch", async () => {
    const watcher = createClient(server.url, memoryStorage())
    const host = createClient(server.url, memoryStorage())
    clients.push(watcher, host)
    const lists: PublicGameSummary[][] = []
    const stop = watchLobby(
      { name: "Wat", avatar: "face-03" },
      { onGames: (games) => lists.push(games), onError: () => undefined },
      watcher,
    )
    await until(() => lists.length > 0)
    const code = await createOnlineGame(
      { name: "Ana", avatar: "face-02" },
      { visibility: "public" },
      host,
    )
    await until(() => lists.at(-1)?.[0]?.code === code)
    expect(lists.at(-1)?.[0]?.hostName).toBe("Ana")
    stop()
    await new Promise((resolve) => setTimeout(resolve, 100))
    const count = lists.length
    host.socket.emit("game:leave", () => undefined)
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(lists.length).toBe(count)
  })

  // Counts what a client emits for one event name.
  const spyEmits = (client: Client, event: string) => {
    const emit = client.socket.emit.bind(client.socket)
    let count = 0
    // biome-ignore lint/suspicious/noExplicitAny: wrapping a typed emit
    ;(client.socket as any).emit = (name: string, ...args: unknown[]) => {
      if (name === event) count++
      // biome-ignore lint/suspicious/noExplicitAny: forwarding
      return (emit as any)(name, ...args)
    }
    return () => count
  }
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

  it("watches once per connection and again after a reconnect", async () => {
    const watcher = createClient(server.url, memoryStorage())
    const host = createClient(server.url, memoryStorage())
    clients.push(watcher, host)
    const hellos = spyEmits(watcher, "session:hello")
    const watches = spyEmits(watcher, "lobby:watch")
    const lists: PublicGameSummary[][] = []
    const stop = watchLobby(
      { name: "Wat", avatar: "face-03" },
      { onGames: (games) => lists.push(games), onError: () => undefined },
      watcher,
    )
    await until(() => lists.length > 0)
    await pause(150)
    expect([hellos(), watches()]).toEqual([1, 1])

    // Drop the transport: the socket reconnects by itself.
    watcher.socket.io.engine.close()
    await until(() => watches() === 2)
    await pause(150)
    expect([hellos(), watches()]).toEqual([2, 2])

    const code = await createOnlineGame(
      { name: "Bea", avatar: "face-04" },
      { visibility: "public" },
      host,
    )
    await until(() => lists.at(-1)?.some((g) => g.code === code) === true)
    stop()
  })

  it("stopping before the hello settles never joins the lobby", async () => {
    const watcher = createClient(server.url, memoryStorage())
    const host = createClient(server.url, memoryStorage())
    clients.push(watcher, host)
    const watches = spyEmits(watcher, "lobby:watch")
    const raw: PublicGameSummary[][] = []
    watcher.socket.on("lobby:games", (games) => raw.push(games))
    const stop = watchLobby(
      { name: "Wat", avatar: "face-03" },
      { onGames: () => undefined, onError: () => undefined },
      watcher,
    )
    stop() // hello still in flight
    await pause(200)
    await createOnlineGame(
      { name: "Cy", avatar: "face-06" },
      { visibility: "public" },
      host,
    )
    await pause(200)
    expect(watches()).toBe(0)
    expect(raw).toEqual([])
  })

  it("does not report a failing hello after stop", async () => {
    const watcher = createClient(server.url, memoryStorage())
    clients.push(watcher)
    const errors: unknown[] = []
    const stop = watchLobby(
      { name: "", avatar: "face-03" }, // rejected by the server
      { onGames: () => undefined, onError: (e) => errors.push(e) },
      watcher,
    )
    stop()
    await pause(300)
    expect(errors).toEqual([])
  })
})
