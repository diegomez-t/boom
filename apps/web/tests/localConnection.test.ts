import { Bot, GAME_STATUS, Game, type GameState, Player } from "@boom/engine"
import { BOT_NAMES, type RoomState } from "@boom/protocol"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  createLocalConnection,
  hasSoloSave,
  nextBot,
  resumeLocalConnection,
  SOLO_SAVE_KEY,
} from "../lib/connection/local"
import type { GameConnection } from "../lib/connection/types"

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

const profile = { name: "Ana", avatar: "face-01" } as const
const timing = { botDelayMs: [10, 20] as [number, number] }

function latest(conn: GameConnection) {
  let state: RoomState | undefined
  const off = conn.subscribe((s) => {
    state = s
  })
  off()
  return state as RoomState
}

/** A solo game (me and the bots), as saved: lobby, or just started. */
function soloState(started = true, bots = 1): GameState {
  const game = new Game({ code: "SOLO00", hostId: "me", rng: () => 0.5 })
  game.addPlayer(new Player({ id: "me", ...profile, isBot: false }))
  for (let n = 1; n <= bots; n++) {
    game.addPlayer(
      new Player({
        id: `bot-${n}`,
        name: BOT_NAMES[n - 1] as string,
        avatar: `face-0${n + 1}`,
        isBot: true,
      }),
    )
  }
  if (started) game.start()
  return game.toState()
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("LocalConnection", () => {
  it("plays a solo game with 3 bots to the end, me driven by a Bot", async () => {
    const conn = createLocalConnection({
      profile,
      botCount: 3,
      settings: { turnDuration: 0 },
      storage: memoryStorage(),
      timing,
    })
    const human = new Bot()

    for (let i = 0; i < 20000; i++) {
      const { game } = latest(conn)
      if (game.status === GAME_STATUS.FINISHED) break
      const action = human.decide({ ...game, viewerId: "me" })
      if (action) {
        try {
          await conn.act(action)
        } catch {
          // not my move right now: wait for the bots
        }
      }
      await vi.advanceTimersByTimeAsync(25)
    }

    expect(latest(conn).game.status).toBe(GAME_STATUS.FINISHED)
    expect(latest(conn).game.winnerId).not.toBeNull()
    conn.dispose()
  })

  it("saves after each change and resumes", async () => {
    const storage = memoryStorage()
    const conn = createLocalConnection({
      profile,
      botCount: 2,
      settings: {},
      storage,
      timing,
    })
    expect(storage.getItem(SOLO_SAVE_KEY)).not.toBeNull()
    const before = storage.getItem(SOLO_SAVE_KEY)
    // Whoever starts, a move is made within a few seconds: mine, or a bot's.
    const human = new Bot()
    for (let i = 0; i < 100 && storage.getItem(SOLO_SAVE_KEY) === before; i++) {
      const action = human.decide(latest(conn).game)
      if (action && latest(conn).game.currentPlayerId === "me") {
        await conn.act(action)
      }
      await vi.advanceTimersByTimeAsync(25)
    }
    expect(storage.getItem(SOLO_SAVE_KEY)).not.toBe(before)
    conn.dispose()

    expect(hasSoloSave(storage)).toBe(true)
    const resumed = resumeLocalConnection({ storage, timing })
    expect(resumed).not.toBeNull()
    expect(latest(resumed as GameConnection).game).toEqual(latest(conn).game)
    resumed?.dispose()
  })

  it("ignores a corrupt save", () => {
    const storage = memoryStorage()
    storage.setItem(SOLO_SAVE_KEY, "{not json")
    expect(resumeLocalConnection({ storage, timing })).toBeNull()
    storage.setItem(SOLO_SAVE_KEY, JSON.stringify({ players: 3 }))
    expect(resumeLocalConnection({ storage, timing })).toBeNull()
    storage.setItem(SOLO_SAVE_KEY, "null")
    expect(resumeLocalConnection({ storage, timing })).toBeNull()
    expect(hasSoloSave(storage)).toBe(false)
  })

  it("drops a save it cannot show, so the solo page never breaks", () => {
    const started = soloState()
    const { peeks: _, ...withoutPeeks } = started
    const rename = (id: string | null) => (id === "me" ? "ana" : id)
    const saves: Record<string, unknown> = {
      lobby: soloState(false),
      finished: { ...started, status: GAME_STATUS.FINISHED },
      withoutMe: {
        ...started,
        hostId: "ana",
        currentPlayerId: rename(started.currentPlayerId),
        players: started.players.map((p) => ({ ...p, id: rename(p.id) })),
      },
      withoutPeeks,
      meOut: {
        ...soloState(true, 2),
        players: soloState(true, 2).players.map((p) =>
          p.id === "me" ? { ...p, eliminated: true } : p,
        ),
      },
    }
    for (const [name, save] of Object.entries(saves)) {
      const storage = memoryStorage()
      storage.setItem(SOLO_SAVE_KEY, JSON.stringify(save))
      expect(hasSoloSave(storage), name).toBe(false)
      expect(storage.getItem(SOLO_SAVE_KEY), name).toBeNull()
      storage.setItem(SOLO_SAVE_KEY, JSON.stringify(save))
      expect(resumeLocalConnection({ storage, timing }), name).toBeNull()
      expect(storage.getItem(SOLO_SAVE_KEY), name).toBeNull()
    }
  })

  it("drops the save once I am out, while the bots play on", async () => {
    // My turn, no Coupe-Mèche in hand, a Méga-Pétard on top of the Réserve.
    const game = Game.fromState(soloState(true, 2))
    const mega = game.reserve.find((c) => c.kind === "mega-petard")
    const me = game.getPlayerById("me")
    if (!mega || !me) throw new Error("unexpected deal")
    game.reserve = [mega, ...game.reserve.filter((c) => c !== mega)]
    me.hand = me.hand.filter((c) => c.kind !== "coupe-meche")
    game.currentPlayerId = "me"
    const storage = memoryStorage()
    storage.setItem(SOLO_SAVE_KEY, JSON.stringify(game.toState()))
    const conn = resumeLocalConnection({ storage, timing })
    if (!conn) throw new Error("the save was not resumed")

    await conn.act({ type: "draw" })
    const { game: view } = latest(conn)
    expect(view.players.find((p) => p.id === "me")?.eliminated).toBe(true)
    expect(view.status).toBe(GAME_STATUS.PLAYING)
    expect(storage.getItem(SOLO_SAVE_KEY)).toBeNull()
    await vi.advanceTimersByTimeAsync(100)
    expect(storage.getItem(SOLO_SAVE_KEY)).toBeNull()
    conn.dispose()
  })

  it("resumes a save where I am placing the Méga-Pétard", async () => {
    const game = Game.fromState(soloState())
    const mega = game.reserve.find((c) => c.kind === "mega-petard")
    if (!mega) throw new Error("no Méga-Pétard in the Réserve")
    game.reserve = game.reserve.filter((c) => c !== mega)
    game.currentPlayerId = "me"
    game.pending = {
      type: "defuse",
      playerId: "me",
      endsAt: Date.now() + 5000,
      card: mega,
    }
    const storage = memoryStorage()
    storage.setItem(SOLO_SAVE_KEY, JSON.stringify(game.toState()))

    // Slow bots: nothing else moves the Réserve meanwhile.
    const slow = { botDelayMs: [60_000, 60_000] as [number, number] }
    const conn = resumeLocalConnection({ storage, timing: slow })
    if (!conn) throw new Error("the save was not resumed")
    expect(latest(conn).game.pending).toMatchObject({
      type: "defuse",
      playerId: "me",
    })
    const reserve = latest(conn).game.reserveCount
    // Time runs out: the held card goes back into the Réserve.
    await vi.advanceTimersByTimeAsync(5100)
    expect(latest(conn).game.pending?.type).not.toBe("defuse")
    expect(latest(conn).game.reserveCount).toBe(reserve + 1)
    const saved = JSON.parse(storage.getItem(SOLO_SAVE_KEY) ?? "null")
    expect(saved.reserve.some((c: { id: string }) => c.id === mega.id)).toBe(
      true,
    )
    conn.dispose()
  })

  it("a not-your-turn action is rejected with ConnectionError(not-your-turn)", async () => {
    // rng 0.99 seats the last bot first: the deal decides nothing else here.
    const conn = createLocalConnection({
      profile,
      botCount: 2,
      settings: { turnDuration: 0 },
      storage: memoryStorage(),
      timing,
      rng: () => 0.99,
    })
    expect(latest(conn).game.currentPlayerId).toBe("bot-2")
    await expect(conn.act({ type: "draw" })).rejects.toMatchObject({
      name: "ConnectionError",
      code: "not-your-turn",
    })
    conn.dispose()
  })

  it("bots get distinct firework names and free faces", () => {
    const conn = createLocalConnection({
      profile,
      botCount: 9,
      settings: { maxPlayers: 10 },
      storage: memoryStorage(),
      timing,
    })
    const players = latest(conn).game.players
    const bots = players.filter((p) => p.isBot)
    expect(new Set(bots.map((p) => p.name)).size).toBe(9)
    for (const bot of bots) expect(BOT_NAMES).toContain(bot.name)
    expect(new Set(players.map((p) => p.avatar)).size).toBe(10)
    conn.dispose()
  })

  it("the turn timer plays for me when it runs out", async () => {
    const conn = createLocalConnection({
      profile,
      botCount: 1,
      settings: { turnDuration: 15 },
      storage: memoryStorage(),
      timing,
    })
    // Let a bot that plays first finish its turn: then it is mine.
    for (let i = 0; i < 40 && latest(conn).game.currentPlayerId !== "me"; i++) {
      await vi.advanceTimersByTimeAsync(25)
    }
    const first = latest(conn)
    expect(first.game.currentPlayerId).toBe("me")
    const turn = first.game.turnNumber
    const left = (first.turnEndsAt as number) - Date.now()
    expect(left).toBeGreaterThan(0)

    await vi.advanceTimersByTimeAsync(left - 100)
    expect(latest(conn).game.turnNumber).toBe(turn)
    await vi.advanceTimersByTimeAsync(500)
    expect(latest(conn).game.turnNumber).toBeGreaterThan(turn)
    conn.dispose()
  })

  it("nextBot yields bot-<n+1> with a BOT_NAMES name, ignoring non-bot ids", () => {
    expect(nextBot(["me", "bot-1", "bot-2"])).toEqual({
      id: "bot-3",
      name: BOT_NAMES[2],
    })
    expect(nextBot(["me"]).id).toBe("bot-1")
  })

  it("leaving keeps the game to resume, and the connection goes inert", async () => {
    const storage = memoryStorage()
    const conn = createLocalConnection({
      profile,
      botCount: 1,
      settings: {},
      storage,
      timing,
    })
    const saved = storage.getItem(SOLO_SAVE_KEY)
    await conn.leave()
    expect(storage.getItem(SOLO_SAVE_KEY)).toBe(saved)
    await conn.act({ type: "draw" })
    await vi.advanceTimersByTimeAsync(5000)
    expect(storage.getItem(SOLO_SAVE_KEY)).toBe(saved)
    expect(vi.getTimerCount()).toBe(0)
    expect(hasSoloSave(storage)).toBe(true)
  })

  it("hasSoloSave starts no timers", () => {
    const storage = memoryStorage()
    createLocalConnection({
      profile,
      botCount: 2,
      settings: {},
      storage,
      timing,
    }).dispose()
    expect(vi.getTimerCount()).toBe(0)
    expect(hasSoloSave(storage)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })
})
