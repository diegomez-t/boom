import { GAME_STATUS, type SettingsUpdate } from "@boom/engine"
import type { RoomState } from "@boom/protocol"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ServerTiming } from "../app.js"
import {
  connect,
  drive,
  emitAck,
  sleep,
  startTestServer,
  type TestSocket,
  until,
} from "./helpers.js"

type Server = Awaited<ReturnType<typeof startTestServer>>
type Client = {
  socket: TestSocket
  token: string
  playerId: string
  gameCode: string | null
  states: RoomState[]
}

const TIMING: ServerTiming = {
  botDelayMs: [5, 20],
  awayAfterMs: 100,
  emptyGameTtlMs: 200,
}

let server: Server
const sockets: TestSocket[] = []

async function client(name: string, token?: string): Promise<Client> {
  const socket = connect(server.url)
  sockets.push(socket)
  const states: RoomState[] = []
  socket.on("game:state", (s) => states.push(s))
  const res = await emitAck(socket, "session:hello", {
    token,
    name,
    avatar: "face-01",
  })
  return { socket, ...res.data, states }
}

async function host(
  settings: SettingsUpdate = {},
  timing: Partial<ServerTiming> = {},
  heartbeat?: { pingInterval: number; pingTimeout: number },
) {
  server = await startTestServer({ ...TIMING, ...timing }, heartbeat)
  const a = await client("Ana")
  const created = await emitAck(a.socket, "game:create", { settings })
  return { a, code: created.data.code as string }
}

// Whether the log shows a move by this player (every turn ends with one).
const playedBy = (s: RoomState, id: string) =>
  s.game.log.some((e) => "by" in e.event && e.event.by === id)

const last = (c: Client) => c.states[c.states.length - 1]
const player = (c: Client, id: string) =>
  last(c)?.game.players.find((p) => p.id === id)

// Only meaningful for a started game and a client not seated in it: the join
// fails either way, and the error tells whether the room still exists.
async function exists(c: Client, code: string) {
  const res = await emitAck(c.socket, "game:join", { code })
  return res.code !== "game-not-found"
}

// Polls (under the rate limit) until the room is gone.
async function untilGone(c: Client, code: string, ms = 3000) {
  const end = Date.now() + ms
  while (await exists(c, code)) {
    if (Date.now() > end) throw new Error("timeout")
    await sleep(60)
  }
}

// A and B playing, then B disconnects and is marked away.
async function awayB() {
  const { a, code } = await host()
  const b = await client("Bob")
  await emitAck(b.socket, "game:join", { code })
  await emitAck(a.socket, "game:start")
  b.socket.disconnect()
  await until(() => player(a, b.playerId)?.isAway === true)
  return { a, b, code }
}

// Waits for socket.io I/O without touching the (fake) timers.
async function untilImmediate(cond: () => boolean, ms = 5000) {
  const end = performance.now() + ms
  while (!cond()) {
    if (performance.now() > end) throw new Error("timeout")
    await new Promise((resolve) => setImmediate(resolve))
  }
}

afterEach(async () => {
  vi.useRealTimers()
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

describe("bots and absences", () => {
  it("host + 2 bots reach the end while the host is driven", async () => {
    const { a } = await host()
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:bot:add")
    const stop = drive([a])
    try {
      expect((await emitAck(a.socket, "game:start")).ok).toBe(true)
      await until(() => last(a)?.game.status === GAME_STATUS.FINISHED, 30_000)
    } finally {
      stop()
    }
    expect(last(a).game.winnerId).not.toBeNull()
    expect(last(a).turnEndsAt).toBeNull()
  }, 40_000)

  it("a disconnected player is marked away after awayAfterMs and bots play for them", async () => {
    const { a, code } = await host()
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    const stop = drive([a])
    try {
      await emitAck(a.socket, "game:start")
      b.socket.disconnect()
      await until(() => player(a, b.playerId)?.isAway === true)
      await until(() => last(a)?.game.status === GAME_STATUS.FINISHED, 30_000)
    } finally {
      stop()
    }
    expect(player(a, b.playerId)?.isAway).toBe(true)
    // B never played: every move of B's seat was the driver's.
    expect(a.states.some((s) => playedBy(s, b.playerId))).toBe(true)
  }, 40_000)

  it("replay after a full game brings everyone back to the lobby and drops away humans", async () => {
    const { a, code } = await host()
    const b = await client("Bob")
    const c = await client("Cy")
    await emitAck(b.socket, "game:join", { code })
    await emitAck(c.socket, "game:join", { code })
    await emitAck(a.socket, "game:bot:add")
    const stop = drive([a, b])
    try {
      await emitAck(a.socket, "game:start")
      c.socket.disconnect()
      await until(() => player(a, c.playerId)?.isAway === true)
      await until(() => last(a)?.game.status === GAME_STATUS.FINISHED, 30_000)
    } finally {
      stop()
    }
    expect(await emitAck(b.socket, "game:replay")).toEqual({
      ok: false,
      code: "not-host",
    })
    expect((await emitAck(a.socket, "game:replay")).ok).toBe(true)
    await until(
      () =>
        last(a)?.game.status === GAME_STATUS.LOBBY &&
        last(b)?.game.status === GAME_STATUS.LOBBY,
    )
    const seated = last(a).game.players.map((p) => p.id)
    expect(seated).toEqual([a.playerId, b.playerId, "bot-1"])
    expect(last(b).game.players.map((p) => p.id)).toEqual(seated)
    expect(last(a).game.players.every((p) => !p.eliminated)).toBe(true)
    // The away player's session was forgotten with its seat.
    const back = await client("Cy", c.token)
    expect(back.gameCode).toBeNull()
    expect(back.playerId).not.toBe(c.playerId)
  }, 40_000)

  it("a host leaving mid-game hands over to a present human, who can replay", async () => {
    const { a, code } = await host()
    await emitAck(a.socket, "game:bot:add")
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    const stop = drive([b])
    try {
      await emitAck(a.socket, "game:start")
      await until(() => last(b)?.game.status === GAME_STATUS.PLAYING)
      expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
      await until(() => last(b)?.game.hostId === b.playerId)
      await until(() => last(b)?.game.status === GAME_STATUS.FINISHED, 30_000)
    } finally {
      stop()
    }
    expect((await emitAck(b.socket, "game:replay")).ok).toBe(true)
    await until(() => last(b)?.game.status === GAME_STATUS.LOBBY)
    expect(last(b).game.players.map((p) => p.id)).toEqual(["bot-1", b.playerId])
  }, 40_000)

  it("an away host at the end hands over to a present human, who can replay", async () => {
    const { a, code } = await host()
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:bot:add")
    const stop = drive([a, b])
    try {
      await emitAck(a.socket, "game:start")
      await until(() => last(b)?.game.status === GAME_STATUS.FINISHED, 30_000)
    } finally {
      stop()
    }
    expect((await emitAck(a.socket, "game:away")).ok).toBe(true)
    await until(() => player(b, a.playerId)?.isAway === true)
    expect(last(b).game.hostId).toBe(b.playerId)
    expect((await emitAck(b.socket, "game:replay")).ok).toBe(true)
    await until(() => last(b)?.game.status === GAME_STATUS.LOBBY)
    expect(last(b).game.players.map((p) => p.id)).toEqual([b.playerId, "bot-1"])
  }, 40_000)

  it("game:join after a reconnect clears isAway", async () => {
    const { a, b, code } = await awayB()
    const back = await client("Bob", b.token)
    expect(back.playerId).toBe(b.playerId)
    expect((await emitAck(back.socket, "game:join", { code })).ok).toBe(true)
    await until(() => player(back, b.playerId)?.isAway === false)
    await until(() => player(a, b.playerId)?.isAway === false)
  })

  it("hello alone never clears isAway", async () => {
    const { a, b, code } = await awayB()
    const back = await client("Bob", b.token)
    expect(back.gameCode).toBe(code)
    // Nothing is expected to happen: give it time to go wrong.
    await sleep(150)
    expect(player(a, b.playerId)?.isAway).toBe(true)
    expect(back.states).toHaveLength(0)
  })

  it("leaving a running game keeps the seat: a bot plays it until game:join takes it back", async () => {
    const { a, code } = await host()
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:bot:add")
    const stop = drive([a])
    try {
      await emitAck(a.socket, "game:start")
      await until(() => last(b)?.game.status === GAME_STATUS.PLAYING)
      expect((await emitAck(b.socket, "game:leave")).ok).toBe(true)
      await until(() => player(a, b.playerId)?.isAway === true)
      // B is still in the game, not eliminated, and stops receiving states.
      expect(player(a, b.playerId)?.eliminated).toBe(false)
      const seen = b.states.length
      const since = Math.max(0, ...last(a).game.log.map((e) => e.seq))
      // A bot plays B's seat in the meantime.
      await until(
        () =>
          last(a).game.log.some(
            (e) =>
              e.seq > since && "by" in e.event && e.event.by === b.playerId,
          ),
        20_000,
      )
      expect(b.states).toHaveLength(seen)
      // The session still knows the game, so the home page can offer it.
      const again = await emitAck(b.socket, "session:hello", {
        token: b.token,
        name: "Bob",
        avatar: "face-01",
      })
      expect(again.data.gameCode).toBe(code)
      // game:join gives the seat back, with B's own hand.
      expect((await emitAck(b.socket, "game:join", { code })).ok).toBe(true)
      await until(() => player(a, b.playerId)?.isAway === false)
      await until(() => b.states.length > seen)
      const mine = player(b, b.playerId)
      if (last(b).game.status === GAME_STATUS.PLAYING && !mine?.eliminated) {
        expect(mine?.hand).toBeDefined()
      }
    } finally {
      stop()
    }
  }, 30_000)

  it("the last human leaving a running game: the room closes after emptyGameTtlMs", async () => {
    const { a, code } = await host({}, { emptyGameTtlMs: 1000 })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    await until(() => last(a)?.game.status === GAME_STATUS.PLAYING)
    expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
    // The seat is kept for a while: A can still come back.
    expect((await emitAck(a.socket, "game:join", { code })).ok).toBe(true)
    expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
    await untilGone(await client("Cy"), code)
  })

  it("turnDuration 15 sets turnEndsAt and the bot plays on expiry", async () => {
    // The fake time below runs past Socket.IO's heartbeat (25 s + 20 s): a
    // ping timeout must not cut the sockets off.
    const { a, code } = await host(
      { turnDuration: 15 },
      {},
      { pingInterval: 300_000, pingTimeout: 300_000 },
    )
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    await until(() => last(a)?.game.players.length === 2)
    expect(last(a).turnEndsAt).toBeNull()
    // Only timers and Date are faked: socket.io I/O keeps running for real.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] })
    const t0 = Date.now()
    await emitAck(a.socket, "game:start")
    await untilImmediate(() => last(a)?.game.status === GAME_STATUS.PLAYING)
    const start = last(a)
    expect(start.turnEndsAt).toBe(t0 + 15_000)
    const current = start.game.currentPlayerId
    const turn = start.game.turnNumber

    // Nobody plays: on expiry the driver plays the turn through. A window it
    // opens waits on the other human, who never answers, for 3 s each.
    for (let i = 0; i < 60 && last(a).game.turnNumber === turn; i++) {
      await vi.advanceTimersByTimeAsync(i === 0 ? 15_000 + 100 : 1000)
      // Lets the states sent meanwhile come in.
      for (let t = 0; t < 10; t++) await new Promise((r) => setImmediate(r))
    }
    await untilImmediate(() => last(a)?.game.turnNumber !== turn)
    const after = last(a)
    expect(current && playedBy(after, current)).toBe(true)
    expect(after.game.players.every((p) => !p.isAway)).toBe(true)
    // The next turn gets its own timer, unless something it waits on pauses
    // it or the game is over.
    if (after.game.status === GAME_STATUS.PLAYING && !after.game.pending) {
      expect(after.turnEndsAt).toBeGreaterThan(t0 + 15_000)
    }
  }, 20_000)

  it("the empty-room TTL deletes a room nobody is connected to", async () => {
    // A TTL long enough for the room to be seen alive first.
    const { a, code } = await host({}, { emptyGameTtlMs: 1000 })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    a.socket.disconnect()
    const c = await client("Cy")
    expect(await exists(c, code)).toBe(true)
    await untilGone(c, code, 3000)
    const back = await client("Ana", a.token)
    expect(back.gameCode).toBeNull()
  })

  it("the empty-room TTL is cancelled when a human comes back", async () => {
    const { a, code } = await host({}, { emptyGameTtlMs: 1000 })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    a.socket.disconnect()
    const back = await client("Ana", a.token)
    expect(back.gameCode).toBe(code)
    expect((await emitAck(back.socket, "game:join", { code })).ok).toBe(true)
    // Past the TTL the room is still there.
    await sleep(1200)
    expect(await exists(await client("Cy"), code)).toBe(true)
  })

  it("stepping away keeps the seat", async () => {
    const { a, code } = await host({}, { emptyGameTtlMs: 1000 })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    expect((await emitAck(a.socket, "game:away")).ok).toBe(true)
    await sleep(150)
    expect(await exists(await client("Cy"), code)).toBe(true)
    const seen = a.states.length
    expect((await emitAck(a.socket, "game:join", { code })).ok).toBe(true)
    await until(() => a.states.length > seen)
    expect(player(a, a.playerId)?.isAway).toBe(false)
    // The TTL armed by the step away is cancelled: well past it, the room
    // is still there.
    await sleep(1200)
    expect(await exists(await client("Dan"), code)).toBe(true)
  })

  it("stepping away with an open socket does not keep the room alive", async () => {
    const { a, code } = await host()
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    await emitAck(a.socket, "game:away")
    await untilGone(await client("Cy"), code)
    // The open socket keeps the session, which no longer points at the room.
    const again = await emitAck(a.socket, "session:hello", {
      token: a.token,
      name: "Ana",
      avatar: "face-01",
    })
    expect(again.data).toMatchObject({ playerId: a.playerId, gameCode: null })
  })

  it("stepping away from a lobby removes the player after awayAfterMs", async () => {
    const { a, code } = await host()
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    await until(() => last(a)?.game.players.length === 2)
    expect((await emitAck(b.socket, "game:away")).ok).toBe(true)
    await until(() => last(a)?.game.players.length === 1)
    const again = await emitAck(b.socket, "session:hello", {
      token: b.token,
      name: "Bob",
      avatar: "face-01",
    })
    expect(again.data).toMatchObject({ playerId: b.playerId, gameCode: null })
  })
})
