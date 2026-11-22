import { io } from "socket.io-client"
import { afterEach, describe, expect, it } from "vitest"
import {
  connect,
  emitAck,
  startTestServer,
  type TestSocket,
} from "./helpers.js"

type Server = Awaited<ReturnType<typeof startTestServer>>

let server: Server
const sockets: TestSocket[] = []

async function setup() {
  server = await startTestServer()
  const socket = connect(server.url)
  sockets.push(socket)
  return socket
}

afterEach(async () => {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

describe("session:hello", () => {
  it("hello without token returns a new token and playerId", async () => {
    const socket = await setup()
    const res = await emitAck(socket, "session:hello", {
      name: "Ana",
      avatar: "face-01",
    })
    expect(res.ok).toBe(true)
    expect(res.data.token).toEqual(expect.any(String))
    expect(res.data.playerId).toEqual(expect.any(String))
    expect(res.data.playerId).not.toBe(res.data.token)
    expect(res.data.gameCode).toBeNull()
  })

  it("hello with a known token returns the same playerId", async () => {
    const socket = await setup()
    const first = await emitAck(socket, "session:hello", {
      name: "Ana",
      avatar: "face-01",
    })
    const other = connect(server.url)
    sockets.push(other)
    const second = await emitAck(other, "session:hello", {
      token: first.data.token,
      name: "Ana",
      avatar: "face-01",
    })
    expect(second.data.playerId).toBe(first.data.playerId)
    expect(second.data.token).toBe(first.data.token)
  })

  it("hello with an unknown token creates a new session", async () => {
    const socket = await setup()
    const res = await emitAck(socket, "session:hello", {
      token: "does-not-exist",
      name: "Ana",
      avatar: "face-01",
    })
    expect(res.ok).toBe(true)
    expect(res.data.token).not.toBe("does-not-exist")
  })

  it("rejects invalid payload with invalid-payload", async () => {
    const socket = await setup()
    const res = await emitAck(socket, "session:hello", {
      name: "",
      avatar: "face-01",
    })
    expect(res).toEqual({ ok: false, code: "invalid-payload" })
  })
})

describe("malformed input", () => {
  it("hello with no payload yields invalid-payload and the server survives", async () => {
    const socket = await setup()
    expect(await emitAck(socket, "session:hello")).toEqual({
      ok: false,
      code: "invalid-payload",
    })
    const ok = await emitAck(socket, "session:hello", {
      name: "Ana",
      avatar: "face-01",
    })
    expect(ok.ok).toBe(true)
  })

  it("hello with a non-object payload yields invalid-payload", async () => {
    const socket = await setup()
    for (const bad of ["x", 42, null, [1]]) {
      expect(await emitAck(socket, "session:hello", bad)).toEqual({
        ok: false,
        code: "invalid-payload",
      })
    }
  })

  it("unknown events with an ack yield invalid-payload", async () => {
    const socket = await setup()
    await emitAck(socket, "session:hello", { name: "Ana", avatar: "face-01" })
    expect(await emitAck(socket, "nope:nothing", { a: 1 })).toEqual({
      ok: false,
      code: "invalid-payload",
    })
    expect(await emitAck(socket, "toString")).toEqual({
      ok: false,
      code: "invalid-payload",
    })
  })
})

describe("origin check", () => {
  it("rejects a foreign Origin and accepts the web origin", async () => {
    await setup()
    const evil = io(server.url, {
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
      extraHeaders: { origin: "http://evil.test" },
    })
    const err = await new Promise((resolve) => {
      evil.on("connect", () => resolve("connected"))
      evil.on("connect_error", () => resolve("rejected"))
    })
    evil.disconnect()
    expect(err).toBe("rejected")

    const good = io(server.url, {
      transports: ["websocket"],
      forceNew: true,
      extraHeaders: { origin: "http://localhost:3000" },
    })
    sockets.push(good)
    const res = await emitAck(good, "session:hello", {
      name: "Ana",
      avatar: "face-01",
    })
    expect(res.ok).toBe(true)
  })
})

describe("guards", () => {
  it("events before hello fail with session-required", async () => {
    const socket = await setup()
    const res = await emitAck(socket, "game:leave")
    expect(res).toEqual({ ok: false, code: "session-required" })
  })

  it("more than 20 events in 1s yields rate-limited", async () => {
    const socket = await setup()
    const results = await Promise.all(
      Array.from({ length: 25 }, () =>
        emitAck(socket, "session:hello", { name: "Ana", avatar: "face-01" }),
      ),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(20)
    expect(
      results.filter((r) => !r.ok && r.code === "rate-limited"),
    ).toHaveLength(5)
  })
})

describe("hardening", () => {
  it("packets without an ack count toward the rate limit", async () => {
    const socket = await setup()
    for (let i = 0; i < 20; i++) socket.emit("lobby:watch" as never)
    expect(
      await emitAck(socket, "session:hello", {
        name: "Ana",
        avatar: "face-01",
      }),
    ).toEqual({ ok: false, code: "rate-limited" })
  })

  it("a packet over 16 kB closes the connection", async () => {
    const socket = await setup()
    await emitAck(socket, "session:hello", { name: "Ana", avatar: "face-01" })
    const closed = new Promise((resolve) => socket.on("disconnect", resolve))
    socket.emit("game:join" as never, { code: "x".repeat(20_000) } as never)
    expect(await closed).toBe("transport close")
  })
})

describe("GET /health", () => {
  it('GET /health returns 200 {"ok":true}', async () => {
    const socket = await setup()
    const res = await fetch(`${server.url}/health`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    void socket
  })
})
