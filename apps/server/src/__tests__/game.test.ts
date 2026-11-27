import {
  type CardView,
  GAME_STATUS,
  type GameAction,
  type GameView,
  isCamelote,
  type SettingsUpdate,
} from "@boom/engine"
import type { RoomState } from "@boom/protocol"
import { afterEach, describe, expect, it } from "vitest"
import type { ServerTiming } from "../app.js"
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
  name: string
  socket: TestSocket
  token: string
  playerId: string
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
  return { name, socket, ...res.data, states }
}

async function twoHumans() {
  server = await startTestServer(TIMING)
  return { a: await client("Ana"), b: await client("Bob") }
}

const last = (c: Client) => c.states[c.states.length - 1] as RoomState
// The latest state of one room (states of a room left behind may trail).
const lastIn = (c: Client, code: string) =>
  c.states.findLast((s) => s.game.code === code)
const hand = (view: GameView) =>
  view.players.find((p) => p.id === view.viewerId)?.hand ?? []

// A play that opens a Contrordre window and, once it resolves, leaves the
// turn to its player with nothing pending: Longue-vue, Grand Chambard, or a
// Paire stealing from targetId.
function turnKeepingPlay(
  cards: CardView[],
  targetId: string,
): GameAction | null {
  const single = cards.find(
    (c) => c.kind === "longue-vue" || c.kind === "grand-chambard",
  )
  if (single) return { type: "play", cardIds: [single.id] }
  for (const card of cards) {
    if (card.kind === "coupe-meche" || card.kind === "fourre-tout") continue
    const twin = cards.find(
      (c) =>
        c !== card &&
        (c.kind === card.kind ||
          (isCamelote(card.kind) && c.kind === "fourre-tout")),
    )
    if (twin) return { type: "play", cardIds: [card.id, twin.id], targetId }
  }
  return null
}

// A and B start a game until its first player holds a turn-keeping play (a
// dealt hand rarely has none; each retry is a new room).
async function windowGame(settings: SettingsUpdate = {}) {
  const { a, b } = await twoHumans()
  for (let attempt = 0; attempt < 5; attempt++) {
    const created = await emitAck(a.socket, "game:create", { settings })
    const code = created.data.code as string
    expect((await emitAck(b.socket, "game:join", { code })).ok).toBe(true)
    expect((await emitAck(a.socket, "game:start")).ok).toBe(true)
    const playing = (c: Client) =>
      lastIn(c, code)?.game.status === GAME_STATUS.PLAYING
    await until(() => playing(a) && playing(b))
    const current = lastIn(a, code)?.game.currentPlayerId
    const [actor, other] = current === a.playerId ? [a, b] : [b, a]
    const view = lastIn(actor, code)?.game as GameView
    const play = turnKeepingPlay(hand(view), other.playerId)
    if (play) return { actor, other, play, code }
  }
  throw new Error("no turn-keeping play in 5 deals")
}

afterEach(async () => {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
})

describe("full games", () => {
  it("two humans play a full game with a counter", async () => {
    const { a, b } = await twoHumans()
    const created = await emitAck(a.socket, "game:create", { settings: {} })
    await emitAck(b.socket, "game:join", { code: created.data.code })
    const windowSeen = () =>
      a.states.some((s) => s.game.pending?.type === "counter-window")
    const stop = drive([a, b])
    try {
      // Any effect card opens a window: a game without one is rare, so a few
      // games are enough.
      for (let game = 0; game < 5 && !windowSeen(); game++) {
        if (game > 0) {
          expect((await emitAck(a.socket, "game:replay")).ok).toBe(true)
        }
        expect((await emitAck(a.socket, "game:start")).ok).toBe(true)
        await until(() => last(a).game.status === GAME_STATUS.FINISHED, 30_000)
        await until(() => last(b).game.status === GAME_STATUS.FINISHED)
      }
    } finally {
      stop()
    }
    expect(windowSeen()).toBe(true)
    expect(
      b.states.some((s) => s.game.pending?.type === "counter-window"),
    ).toBe(true)
    expect(last(a).game.winnerId).toBe(last(b).game.winnerId)
    expect([a.playerId, b.playerId]).toContain(last(a).game.winnerId)
  }, 60_000)

  it("no state ever carries another player's hand", async () => {
    const { a, b } = await twoHumans()
    const created = await emitAck(a.socket, "game:create", { settings: {} })
    await emitAck(b.socket, "game:join", { code: created.data.code })
    await emitAck(a.socket, "game:bot:add")
    await emitAck(a.socket, "game:bot:add")
    const stop = drive([a, b])
    try {
      expect((await emitAck(a.socket, "game:start")).ok).toBe(true)
      await until(() => last(a).game.status === GAME_STATUS.FINISHED, 30_000)
      await until(() => last(b).game.status === GAME_STATUS.FINISHED)
    } finally {
      stop()
    }

    for (const c of [a, b]) {
      for (const { game } of c.states) {
        for (const p of game.players) {
          if (p.id === c.playerId) expect(p.hand).toBeDefined()
          else expect(p.hand).toBeUndefined()
        }
      }
    }

    // Every broadcast reaches A and B in the same order: from B's join on,
    // the i-th state of B and the matching state of A show the same moment.
    const offset = a.states.findIndex((s) =>
      s.game.players.some((p) => p.id === b.playerId),
    )
    expect(a.states.length - offset).toBe(b.states.length)
    // The ashes and the cards a player looked at are left out: a card can
    // move there from a hand between two states.
    const shown = ({ game }: RoomState) => {
      const { ashesTop: _ashes, peek: _peek, ...rest } = game
      return JSON.stringify(rest)
    }
    const leaks = (seen: RoomState, other: RoomState) =>
      hand(other.game)
        .map((card) => card.id)
        .filter((id) => shown(seen).includes(JSON.stringify(id)))
    let dealt = 0
    b.states.forEach((bState, i) => {
      const aState = a.states[offset + i] as RoomState
      expect(aState.game.turnNumber).toBe(bState.game.turnNumber)
      expect(aState.game.log.at(-1)?.seq).toBe(bState.game.log.at(-1)?.seq)
      if (hand(bState.game).length > 0) dealt++
      expect(leaks(aState, bState)).toEqual([])
      expect(leaks(bState, aState)).toEqual([])
    })
    expect(dealt).toBeGreaterThan(0)
  }, 40_000)
})

describe("counter windows", () => {
  it("a player reconnecting mid-window gets the window back", async () => {
    const { actor, other, play, code } = await windowGame()
    expect(
      (await emitAck(actor.socket, "game:action", { action: play })).ok,
    ).toBe(true)
    other.socket.disconnect()
    const back = await client(other.name, other.token)
    expect(back.playerId).toBe(other.playerId)
    expect((await emitAck(back.socket, "game:join", { code })).ok).toBe(true)
    await until(() => back.states.length > 0)
    const first = back.states[0] as RoomState
    expect(first.game.pending?.type).toBe("counter-window")
    expect(first.game.pending).toMatchObject({
      eligible: [other.playerId],
      passed: [],
    })
  })

  it("a late pass is refused and the game goes on", async () => {
    const { actor, other, play, code } = await windowGame()
    expect(
      (await emitAck(actor.socket, "game:action", { action: play })).ok,
    ).toBe(true)
    await until(
      () => lastIn(actor, code)?.game.pending?.type === "counter-window",
    )
    // Nobody answers: the window closes on its own after 5 s.
    await until(() => lastIn(actor, code)?.game.pending === null, 7000)
    expect(
      await emitAck(other.socket, "game:action", { action: { type: "pass" } }),
    ).toEqual({ ok: false, code: "invalid-turn-state" })
    expect(lastIn(actor, code)?.game.currentPlayerId).toBe(actor.playerId)
    expect(
      await emitAck(actor.socket, "game:action", { action: { type: "draw" } }),
    ).toEqual({ ok: true, data: undefined })
  }, 10_000)

  it("the turn timer pauses during a counter window", async () => {
    const { actor, other, play, code } = await windowGame({ turnDuration: 15 })
    expect(lastIn(actor, code)?.turnEndsAt).toEqual(expect.any(Number))
    const before = actor.states.length
    expect(
      (await emitAck(actor.socket, "game:action", { action: play })).ok,
    ).toBe(true)
    await until(
      () => lastIn(actor, code)?.game.pending?.type === "counter-window",
    )
    expect(
      (await emitAck(other.socket, "game:action", { action: { type: "pass" } }))
        .ok,
    ).toBe(true)
    await until(() => lastIn(actor, code)?.game.pending === null)
    const since = actor.states.slice(before)
    const during = since.filter(
      (s) => s.game.pending?.type === "counter-window",
    )
    expect(during.length).toBeGreaterThan(0)
    for (const s of during) expect(s.turnEndsAt).toBeNull()
    const resumed = lastIn(actor, code) as RoomState
    expect(resumed.game.currentPlayerId).toBe(actor.playerId)
    expect(resumed.turnEndsAt).toBeGreaterThan(Date.now())
    expect(resumed.turnEndsAt).toBeLessThanOrEqual(Date.now() + 15_000)
  })
})
