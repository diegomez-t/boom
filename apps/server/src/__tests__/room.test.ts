import { GAME_STATUS, type GameView, type SettingsUpdate } from "@boom/engine"
import { BOT_NAMES, CODE_ALPHABET, type RoomState } from "@boom/protocol"
import { Server } from "socket.io"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  createServer,
  DEFAULT_SERVER_TIMING,
  type ServerTiming,
} from "../app.js"
import { Room, type RoomDeps } from "../room.js"
import { Sessions } from "../sessions.js"
import { MemoryGameStore } from "../store.js"
import {
  connect,
  drive,
  emitAck,
  startTestServer,
  type TestSocket,
  until,
} from "./helpers.js"

type Server = Awaited<ReturnType<typeof startTestServer>>
type Client = {
  socket: TestSocket
  token: string
  playerId: string
  states: GameView[]
}

let server: Server
const sockets: TestSocket[] = []

async function client(name: string): Promise<Client> {
  const socket = connect(server.url)
  sockets.push(socket)
  const states: GameView[] = []
  socket.on("game:state", (s) => states.push(s.game))
  const res = await emitAck(socket, "session:hello", {
    name,
    avatar: "face-01",
  })
  return { socket, ...res.data, states }
}

async function lobby(
  settings: SettingsUpdate = {},
  timing?: Partial<ServerTiming>,
) {
  server = await startTestServer(timing)
  const a = await client("Ana")
  const b = await client("Bob")
  const created = await emitAck(a.socket, "game:create", {
    settings,
  })
  return { a, b, code: created.data.code as string }
}

const last = (c: Client) => c.states[c.states.length - 1]

afterEach(async () => {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

describe("rooms", () => {
  it("create returns a 6-char code and A receives game:state in LOBBY", async () => {
    const { a, code } = await lobby()
    expect(code).toHaveLength(6)
    for (const char of code) expect(CODE_ALPHABET).toContain(char)
    await until(() => a.states.length > 0)
    expect(last(a).status).toBe(GAME_STATUS.LOBBY)
    expect(last(a).hostId).toBe(a.playerId)
  })

  it("each state carries the server's clock", async () => {
    server = await startTestServer()
    const a = await client("Ana")
    const received: RoomState[] = []
    a.socket.on("game:state", (s) => received.push(s))
    const before = Date.now()
    await emitAck(a.socket, "game:create", { settings: {} })
    await until(() => received.length > 0)
    const { serverNow } = received[0] as RoomState
    expect(serverNow).toBeGreaterThanOrEqual(before)
    expect(serverNow).toBeLessThanOrEqual(Date.now())
  })

  it("B joins by lowercase code and both receive 2 players", async () => {
    const { a, b, code } = await lobby()
    const res = await emitAck(b.socket, "game:join", {
      code: code.toLowerCase(),
    })
    expect(res.ok).toBe(true)
    await until(
      () => last(a)?.players.length === 2 && last(b)?.players.length === 2,
    )
  })

  it("join unknown code fails with game-not-found", async () => {
    const { b } = await lobby()
    const res = await emitAck(b.socket, "game:join", { code: "ABCDEF" })
    expect(res).toEqual({ ok: false, code: "game-not-found" })
  })

  it("join a full game fails with game-full", async () => {
    const { b, code } = await lobby({ maxPlayers: 2 })
    await emitAck((await client("Cy")).socket, "game:join", { code })
    const res = await emitAck(b.socket, "game:join", { code })
    expect(res).toEqual({ ok: false, code: "game-full" })
  })

  it("join a started game fails with game-started", async () => {
    const { a, b, code } = await lobby()
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:start")
    const res = await emitAck(b.socket, "game:join", { code })
    expect(res).toEqual({ ok: false, code: "game-started" })
  })

  it("non-host start/settings/bot:add fail with not-host", async () => {
    const { b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    for (const [event, payload] of [
      ["game:start", undefined],
      ["game:settings", { settings: { maxPlayers: 3 } }],
      ["game:bot:add", undefined],
    ] as const) {
      expect(await emitAck(b.socket, event, payload)).toEqual({
        ok: false,
        code: "not-host",
      })
    }
  })

  it("a session outside the room fails with not-in-game", async () => {
    const { b } = await lobby()
    const res = await emitAck(b.socket, "game:start")
    expect(res).toEqual({ ok: false, code: "not-in-game" })
  })

  it("B reloads (new socket, same token), rejoins and gets the current state back", async () => {
    const { b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    const reloaded = connect(server.url)
    sockets.push(reloaded)
    const states: GameView[] = []
    reloaded.on("game:state", (s) => states.push(s.game))
    const res = await emitAck(reloaded, "session:hello", {
      token: b.token,
      name: "Bob",
      avatar: "face-01",
    })
    expect(res.data.gameCode).toBe(code)
    expect(states).toHaveLength(0)
    expect((await emitAck(reloaded, "game:join", { code })).ok).toBe(true)
    await until(() => states.length > 0)
    expect(states[0].players).toHaveLength(2)
    expect(states[0].players.find((p) => p.id === b.playerId)?.isAway).toBe(
      false,
    )
  })

  it("host leaving transfers host to B", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
    await until(() => last(b)?.players.length === 1)
    expect(last(b).hostId).toBe(b.playerId)
  })

  it("host leaving skips a bot: the next human is host and can start", async () => {
    const { a, b, code } = await lobby()
    await emitAck(a.socket, "game:bot:add")
    await emitAck(b.socket, "game:join", { code })
    await until(() => last(b)?.players.length === 3)
    expect(last(b).players.map((p) => p.id)).toEqual([
      a.playerId,
      "bot-1",
      b.playerId,
    ])
    expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
    await until(() => last(b)?.players.length === 2)
    expect(last(b).hostId).toBe(b.playerId)
    expect((await emitAck(b.socket, "game:start")).ok).toBe(true)
  })

  it("replay before the game is finished fails with invalid-turn-state", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:start")
    expect(await emitAck(a.socket, "game:replay")).toEqual({
      ok: false,
      code: "invalid-turn-state",
    })
  })

  it("a failed join keeps the player in their current room", async () => {
    const { a, b, code } = await lobby(
      {},
      { botDelayMs: [5, 20], awayAfterMs: 300 },
    )
    await emitAck(b.socket, "game:join", { code })
    const c = await client("Cy")
    const other = await emitAck(c.socket, "game:create", {
      settings: { maxPlayers: 2 },
    })
    await emitAck((await client("Di")).socket, "game:join", {
      code: other.data.code,
    })
    const res = await emitAck(b.socket, "game:join", { code: other.data.code })
    expect(res).toEqual({ ok: false, code: "game-full" })
    expect(
      (
        await emitAck(b.socket, "game:action", {
          action: { type: "draw" },
        })
      ).code,
    ).toBe("not-playing")
    await emitAck(a.socket, "game:bot:add")
    await until(() => last(b)?.players.length === 3)

    // A failed join does not cancel an absence under way: B stepped away
    // from the running game, and the driver ends up playing for B.
    const stop = drive([a])
    try {
      expect((await emitAck(a.socket, "game:start")).ok).toBe(true)
      expect((await emitAck(b.socket, "game:away")).ok).toBe(true)
      expect(
        await emitAck(b.socket, "game:join", { code: other.data.code }),
      ).toEqual({ ok: false, code: "game-full" })
      const seat = () => last(a)?.players.find((p) => p.id === b.playerId)
      await until(() => seat()?.isAway === true)
      await until(() =>
        last(a).log.some((e) => "by" in e.event && e.event.by === b.playerId),
      )
    } finally {
      stop()
    }
  }, 20_000)

  it("re-hello with another token leaves the old game's socket room", async () => {
    const { a, code } = await lobby()
    const before = a.states.length
    const res = await emitAck(a.socket, "session:hello", {
      name: "Zed",
      avatar: "face-02",
    })
    expect(res.data.playerId).not.toBe(a.playerId)
    const b = await client("Bob")
    await emitAck(b.socket, "game:join", { code })
    await until(() => last(b)?.players.length === 2)
    expect(a.states.length).toBe(before)
  })

  it("the last human leaving deletes the room", async () => {
    const { a, b, code } = await lobby()
    await emitAck(a.socket, "game:bot:add")
    expect((await emitAck(a.socket, "game:leave")).ok).toBe(true)
    expect(await emitAck(b.socket, "game:join", { code })).toEqual({
      ok: false,
      code: "game-not-found",
    })
  })

  it("each bot added gets a face no other player has", async () => {
    const { a } = await lobby({ maxPlayers: 10 })
    for (let i = 0; i < 7; i++) await emitAck(a.socket, "game:bot:add")
    await until(() => last(a)?.players.length === 8)
    const avatars = last(a).players.map((p) => p.avatar)
    expect(new Set(avatars).size).toBe(8)
    expect(avatars).not.toContain("bot")
  })

  it("host removes a bot; humans and started games are refused", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:bot:add")
    await until(() => last(a)?.players.length === 4)
    expect(
      await emitAck(a.socket, "game:bot:remove", { botId: b.playerId }),
    ).toEqual({ ok: false, code: "player-not-found" })
    expect(
      (await emitAck(a.socket, "game:bot:remove", { botId: "bot-1" })).ok,
    ).toBe(true)
    await until(() => last(a)?.players.length === 3)
    await emitAck(a.socket, "game:start")
    expect(
      await emitAck(a.socket, "game:bot:remove", { botId: "bot-2" }),
    ).toEqual({ ok: false, code: "game-started" })
  })

  it("maxPlayers below the seated count is clamped to it", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:bot:add")
    expect(
      await emitAck(a.socket, "game:settings", { settings: { maxPlayers: 2 } }),
    ).toEqual({ ok: true, data: undefined })
    await until(() => last(a)?.settings.maxPlayers === 3)
    expect(
      (
        await emitAck(a.socket, "game:settings", {
          settings: { maxPlayers: 5 },
        })
      ).ok,
    ).toBe(true)
    await until(() => last(a)?.settings.maxPlayers === 5)
  })

  it("game:create fails with server-full once maxRooms rooms exist", async () => {
    server = await createServer({
      port: 0,
      webOrigin: "http://localhost:3000",
      maxRooms: 1,
    })
    const a = await client("Ana")
    const b = await client("Bob")
    expect((await emitAck(a.socket, "game:create", { settings: {} })).ok).toBe(
      true,
    )
    expect(await emitAck(b.socket, "game:create", { settings: {} })).toEqual({
      ok: false,
      code: "server-full",
    })
  })

  it("joining another room leaves the previous one", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    const c = await client("Cy")
    const other = await emitAck(c.socket, "game:create", { settings: {} })
    expect(
      (await emitAck(b.socket, "game:join", { code: other.data.code })).ok,
    ).toBe(true)
    await until(() => last(a)?.players.length === 1)
    expect(last(b).code).toBe(other.data.code)
  })
})

describe("per-player views", () => {
  it("each player receives only their own hand", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:start")
    const playing = (c: Client) =>
      c.states.find((g) => g.status === GAME_STATUS.PLAYING)
    await until(() => !!playing(a) && !!playing(b))
    const seen = (c: Client, id: string) =>
      playing(c)?.players.find((p) => p.id === id)
    expect(seen(a, a.playerId)?.hand?.length).toBeGreaterThan(0)
    expect(seen(a, b.playerId)?.hand).toBeUndefined()
    expect(seen(b, b.playerId)?.hand?.length).toBeGreaterThan(0)
    expect(seen(b, a.playerId)?.hand).toBeUndefined()
    expect(playing(a)?.viewerId).toBe(a.playerId)
    expect(playing(b)?.viewerId).toBe(b.playerId)
  })

  it("a socket that reloads and joins again is subscribed to its own view", async () => {
    const { a, b, code } = await lobby()
    await emitAck(b.socket, "game:join", { code })
    const reloaded = connect(server.url)
    sockets.push(reloaded)
    const states: GameView[] = []
    reloaded.on("game:state", (s) => states.push(s.game))
    await emitAck(reloaded, "session:hello", {
      token: b.token,
      name: "Bob",
      avatar: "face-01",
    })
    await emitAck(reloaded, "game:join", { code })
    await emitAck(a.socket, "game:start")
    await until(() => states.some((g) => g.status === GAME_STATUS.PLAYING))
    const view = states.find((g) => g.status === GAME_STATUS.PLAYING)
    expect(view?.viewerId).toBe(b.playerId)
    expect(view?.players.find((p) => p.id === a.playerId)?.hand).toBeUndefined()
  })

  it("leaving a running game keeps the seat away, and game:join takes it back", async () => {
    // Bots wait a full minute: nothing moves while the test looks.
    const { a, b, code } = await lobby({}, { botDelayMs: [60_000, 60_000] })
    await emitAck(b.socket, "game:join", { code })
    await emitAck(a.socket, "game:start")
    await until(() => last(b)?.status === GAME_STATUS.PLAYING)
    const hand = () =>
      last(b)
        ?.players.find((p) => p.id === b.playerId)
        ?.hand?.map((c) => c.id)
    const before = hand()
    expect((await emitAck(b.socket, "game:leave")).ok).toBe(true)
    await until(
      () => last(a)?.players.find((p) => p.id === b.playerId)?.isAway === true,
    )
    const seat = last(a).players.find((p) => p.id === b.playerId)
    expect(seat?.eliminated).toBe(false)
    expect(last(a).status).toBe(GAME_STATUS.PLAYING)
    const seen = b.states.length
    expect((await emitAck(b.socket, "game:join", { code })).ok).toBe(true)
    await until(() => b.states.length > seen)
    expect(last(a).players.find((p) => p.id === b.playerId)?.isAway).toBe(false)
    expect(hand()).toEqual(before)
  })
})

describe("bots", () => {
  it("bots get firework names and free faces", async () => {
    const { a } = await lobby()
    for (let i = 0; i < 3; i++) await emitAck(a.socket, "game:bot:add")
    await until(() => last(a)?.players.length === 4)
    const bots = last(a).players.filter((p) => p.isBot)
    expect(bots.map((p) => p.name)).toEqual(BOT_NAMES.slice(0, 3))
    expect(new Set(last(a).players.map((p) => p.avatar)).size).toBe(4)
  })

  it("a bot takes a numbered name once every firework name is taken", async () => {
    server = await startTestServer()
    const a = await client(BOT_NAMES[0])
    // The host takes the first name: the n-th bot finds none left.
    const n = BOT_NAMES.length
    await emitAck(a.socket, "game:create", {
      settings: { maxPlayers: n + 1 },
    })
    for (let i = 0; i < n; i++) await emitAck(a.socket, "game:bot:add")
    await until(() => last(a)?.players.length === n + 1)
    const names = last(a).players.map((p) => p.name)
    expect(names).toEqual([...BOT_NAMES, `Bot ${n}`])
  })

  it("a bot's face is drawn with the cryptographic rng, never Math.random", async () => {
    const { a } = await lobby()
    const random = vi.spyOn(Math, "random")
    try {
      await emitAck(a.socket, "game:bot:add")
      await until(() => last(a)?.players.length === 2)
      expect(random).not.toHaveBeenCalled()
    } finally {
      random.mockRestore()
    }
  })
})

describe("replay", () => {
  function fixture() {
    const io = new Server()
    const deps: RoomDeps = {
      io,
      store: new MemoryGameStore(),
      sessions: new Sessions(),
      timing: { ...DEFAULT_SERVER_TIMING, botDelayMs: [60_000, 60_000] },
      maxRooms: 10,
    }
    const hello = (name: string) =>
      deps.sessions.hello({ name, avatar: "face-01" })
    return { deps, hello }
  }

  it("replay removes away humans from the lobby; only the host may replay", () => {
    const { deps, hello } = fixture()
    const [a, b, c] = [hello("Ana"), hello("Bob"), hello("Cy")]
    const room = new Room({ code: "ABCDEF", host: a, settings: {} }, deps)
    try {
      deps.store.set(room)
      room.join(b)
      room.join(c)
      room.start(a.playerId)
      room.setAway(b.playerId)
      // The game is over (full games over the wire: bots.test.ts).
      room.game.status = GAME_STATUS.FINISHED
      expect(() => room.replay(c.playerId)).toThrow(
        expect.objectContaining({ code: "not-host" }),
      )
      room.replay(a.playerId)
      expect(room.game.status).toBe(GAME_STATUS.LOBBY)
      expect(room.game.players.map((p) => p.id)).toEqual([
        a.playerId,
        c.playerId,
      ])
      expect(b.gameCode).toBeNull()
      expect(deps.sessions.byPlayerId(b.playerId)).toBeUndefined()
      expect(a.gameCode).toBe("ABCDEF")
    } finally {
      // The io server is not attached: the room's timers are all it holds.
      room.dispose()
    }
  })
})
