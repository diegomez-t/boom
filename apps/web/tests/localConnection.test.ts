import { Bot, GAME_STATUS } from "@boom/engine"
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

  it("a not-your-turn action is rejected with ConnectionError(not-your-turn)", async () => {
    const conn = createLocalConnection({
      profile,
      botCount: 2,
      settings: { turnDuration: 0 },
      storage: memoryStorage(),
      timing,
    })
    for (let i = 0; i < 100; i++) {
      if (latest(conn).game.currentPlayerId !== "me") break
      await conn.act({ type: "draw" })
      await vi.advanceTimersByTimeAsync(25)
    }
    expect(latest(conn).game.currentPlayerId).not.toBe("me")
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

  it("is inert after leave: the save is gone and stays gone", async () => {
    const storage = memoryStorage()
    const conn = createLocalConnection({
      profile,
      botCount: 1,
      settings: {},
      storage,
      timing,
    })
    await conn.leave()
    expect(storage.getItem(SOLO_SAVE_KEY)).toBeNull()
    await conn.act({ type: "draw" })
    await vi.advanceTimersByTimeAsync(5000)
    expect(storage.getItem(SOLO_SAVE_KEY)).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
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
