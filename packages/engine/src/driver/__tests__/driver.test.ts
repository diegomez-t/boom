import { afterEach, describe, expect, it, vi } from "vitest"
import { type Rig, rigGame } from "../../__tests__/helpers.js"
import type { GameAction } from "../../actions.js"
import { Bot } from "../../bot/index.js"
import { GAME_STATUS } from "../../constants.js"
import type { Rng } from "../../rng.js"
import { type DriverHost, GameDriver } from "../GameDriver.js"
import type { Timers } from "../timers.js"
import { createFakeTimers } from "./fakeTimers.js"

type Act = { id: string; action: GameAction; at: number }

// Cycles through the given values, so delays stay predictable.
function cycle(...values: number[]): Rng {
  let i = 0
  return () => values[i++ % values.length] as number
}

function setup(
  rig: Rig,
  options: {
    rng?: Rng
    timers?: (fake: ReturnType<typeof createFakeTimers>) => Timers
    failActs?: number
  } = {},
) {
  const { game, clock } = rigGame(rig)
  const fake = createFakeTimers(clock)
  const acts: Act[] = []
  let expires = 0
  let failActs = options.failActs ?? 0
  const host: DriverHost = {
    game,
    act(id, action) {
      if (failActs > 0) {
        failActs--
        throw new Error("network hiccup")
      }
      game.apply(id, action)
      acts.push({ id, action, at: clock.now })
      driver.schedule()
    },
    expire() {
      expires++
      game.expire()
      driver.schedule()
    },
  }
  const driver = new GameDriver(host, {
    timers: options.timers ? options.timers(fake) : fake,
    botDelayMs: [600, 1200],
    rng: options.rng ?? cycle(0.5),
  })
  driver.schedule()
  return {
    game,
    clock,
    fake,
    host,
    driver,
    acts,
    expires: () => expires,
    by: (id: string) => acts.filter((a) => a.id === id),
  }
}

const quietReserve = ["planque", "planque", "planque", "planque"]

function botTurn(rng?: Rng, failActs?: number) {
  return setup(
    {
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
      current: "p2",
      bots: ["p2"],
    },
    { rng, failActs },
  )
}

function chambard(bots: string[], p3: string[] = ["boulon-rouille"]) {
  return setup(
    {
      players: 3,
      hands: {
        p1: ["grand-chambard", "boulon-rouille"],
        p2: ["boulon-rouille"],
        p3,
      },
      reserve: [...quietReserve],
      bots,
    },
    { rng: cycle(0.1, 0.9) },
  )
}

const playChambard = (host: DriverHost) =>
  host.act("p1", { type: "play", cardIds: ["grand-chambard-1"] })

afterEach(() => {
  vi.restoreAllMocks()
})

describe("createFakeTimers", () => {
  it("fires due timers in order, including ones set while advancing", () => {
    const clock = { now: 0 }
    const timers = createFakeTimers(clock)
    const fired: string[] = []
    timers.set(() => fired.push("b"), 20)
    timers.set(() => {
      fired.push("a")
      timers.set(() => fired.push("a2"), 5)
    }, 10)
    const late = timers.set(() => fired.push("never"), 25)
    timers.clear(late)
    expect(timers.pending()).toBe(2)
    timers.advance(15)
    expect(fired).toEqual(["a", "a2"])
    expect(timers.now()).toBe(15)
    timers.advance(100)
    expect(fired).toEqual(["a", "a2", "b"])
    expect(clock.now).toBe(115)
    expect(timers.pending()).toBe(0)
  })
})

describe("GameDriver", () => {
  it("plays a bot turn after a delay within botDelayMs", () => {
    for (const [value, delay] of [
      [0, 600],
      [0.5, 900],
      [0.999999, 1200],
    ] as const) {
      const t = botTurn(cycle(value))
      t.fake.advance(599)
      expect(t.acts).toEqual([])
      t.fake.advance(delay - 599)
      expect(t.by("p2")).toHaveLength(1)
      expect(t.by("p2")[0]?.at).toBe(delay)
    }
  })

  it("does not play for a connected human", () => {
    const t = setup({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    expect(t.fake.pending()).toBe(0)
    t.fake.advance(60_000)
    expect(t.acts).toEqual([])
  })

  it("plays for an away player", () => {
    const t = setup({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    t.game.setAway("p1", true)
    t.driver.schedule()
    t.fake.advance(1200)
    expect(t.by("p1")).toHaveLength(1)
    expect(t.game.currentPlayerId).toBe("p2")
  })

  it("stops playing for a player who comes back", () => {
    const t = setup({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    t.game.setAway("p1", true)
    t.driver.schedule()
    t.game.setAway("p1", false)
    t.driver.schedule()
    expect(t.fake.pending()).toBe(0)
    t.fake.advance(5000)
    expect(t.acts).toEqual([])
  })

  it("skips a step whose player no longer needs the driver", () => {
    const t = setup({
      players: 2,
      hands: { p1: ["boulon-rouille"], p2: ["boulon-rouille"] },
      reserve: [...quietReserve],
    })
    t.game.setAway("p1", true)
    t.driver.schedule()
    // Back without a schedule() call: the step must check at fire time.
    t.game.setAway("p1", false)
    t.fake.advance(5000)
    expect(t.acts).toEqual([])
  })

  it("bots answer a counter window, each with its own delay", () => {
    const t = chambard(["p2", "p3"])
    playChambard(t.host)
    t.fake.advance(599)
    expect(t.acts).toHaveLength(1)
    t.fake.advance(601)
    const answers = t.acts.slice(1)
    expect(answers.map((a) => a.id).sort()).toEqual(["p2", "p3"])
    for (const a of answers) {
      expect(a.action.type).toMatch(/^(pass|counter)$/)
      expect(a.at).toBeGreaterThanOrEqual(600)
      expect(a.at).toBeLessThanOrEqual(1200)
    }
    // Own draws: 0.1 then 0.9 of the range, kept when the other one passes.
    expect(t.by("p2")[0]?.at).toBe(660)
    expect(t.by("p3")[0]?.at).toBe(1140)
    expect(t.game.pending).toBeNull()
    expect(t.expires()).toBe(0)
  })

  it("keeps an armed step while the decision point is unchanged", () => {
    let draws = 0
    const t = setup(
      {
        players: 3,
        hands: {
          p1: ["grand-chambard", "boulon-rouille"],
          p2: ["boulon-rouille"],
        },
        reserve: [...quietReserve],
        bots: ["p2"],
      },
      // 0.9 for p2's step, then 0 for any later draw.
      { rng: () => (draws++ === 0 ? 0.9 : 0) },
    )
    playChambard(t.host)
    t.fake.advance(100)
    t.host.act("p3", { type: "pass" })
    // Same window: p2's step and the deadline timer, nothing re-drawn.
    expect(t.fake.pending()).toBe(2)
    t.fake.advance(1100)
    expect(t.by("p2").map((a) => a.at)).toEqual([1140])
  })

  it("a step from a closed window never fires in the next one", () => {
    const t = setup(
      {
        players: 3,
        hands: {
          p1: ["grand-chambard", "boulon-rouille"],
          p2: ["boulon-rouille"],
          p3: ["contrordre"],
        },
        reserve: [...quietReserve],
        bots: ["p2"],
      },
      { rng: cycle(0.9) },
    )
    playChambard(t.host)
    // p2's step is armed for 1140 ms in the first window.
    t.fake.advance(500)
    t.host.act("p3", { type: "counter", cardId: "contrordre-1" })
    t.fake.advance(1199 - 500)
    expect(t.by("p2")).toEqual([])
    // Re-drawn from the counter: 500 + 1140.
    t.fake.advance(1640 - 1199)
    expect(t.by("p2")).toHaveLength(1)
    expect(t.by("p2")[0]?.at).toBe(1640)
  })

  it("a counter in the same millisecond still re-draws the steps", () => {
    let draws = 0
    const t = setup(
      {
        players: 3,
        hands: {
          p1: ["grand-chambard", "boulon-rouille"],
          p2: ["boulon-rouille"],
          p3: ["contrordre"],
        },
        reserve: [...quietReserve],
        bots: ["p2"],
      },
      // 0.9 for p2's first step, then 0 for any later draw.
      { rng: () => (draws++ === 0 ? 0.9 : 0) },
    )
    playChambard(t.host)
    // Same endsAt: only the counter count tells the windows apart.
    t.host.act("p3", { type: "counter", cardId: "contrordre-1" })
    expect(t.fake.pending()).toBe(2)
    t.fake.advance(1200)
    expect(t.by("p2").map((a) => a.at)).toEqual([600])
  })

  it("expires the window at its deadline when a human stays silent", () => {
    const t = chambard([])
    playChambard(t.host)
    t.fake.advance(2999)
    expect(t.game.pending?.type).toBe("counter-window")
    expect(t.expires()).toBe(0)
    t.fake.advance(1)
    expect(t.expires()).toBe(1)
    expect(t.game.pending).toBeNull()
    expect(t.fake.pending()).toBe(0)
  })

  it("re-arms when the deadline timer fires early", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    // A clock 5 ms ahead of the game's: the deadline timer fires early.
    const t = setup(
      {
        players: 3,
        hands: { p1: ["grand-chambard"] },
        reserve: [...quietReserve],
      },
      { timers: (fake) => ({ ...fake, now: () => fake.now() + 5 }) },
    )
    playChambard(t.host)
    t.fake.advance(2995)
    expect(t.expires()).toBe(1)
    expect(t.game.pending?.type).toBe("counter-window")
    expect(t.fake.pending()).toBe(1)
    t.fake.advance(4)
    expect(t.game.pending?.type).toBe("counter-window")
    t.fake.advance(1)
    expect(t.game.pending).toBeNull()
    expect(t.fake.pending()).toBe(0)
    expect(error).not.toHaveBeenCalled()
  })

  it("logs an unexpected expire error without retrying", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const t = chambard([])
    playChambard(t.host)
    // The game ends behind the driver's back: expire() refuses.
    t.game.status = GAME_STATUS.FINISHED
    t.fake.advance(3000)
    expect(t.expires()).toBe(1)
    expect(error).toHaveBeenCalledTimes(1)
    expect(t.fake.pending()).toBe(0)
    t.fake.advance(60_000)
    expect(t.expires()).toBe(1)
  })

  it("plays for an away player who owes a tribute", () => {
    const t = setup({
      players: 2,
      hands: { p1: ["tribut"], p2: ["bobine-de-fil", "boulon-rouille"] },
      reserve: [...quietReserve],
    })
    t.host.act("p1", { type: "play", cardIds: ["tribut-1"], targetId: "p2" })
    t.host.act("p2", { type: "pass" })
    expect(t.game.pending?.type).toBe("tribute")
    t.game.setAway("p2", true)
    t.driver.schedule()
    t.fake.advance(1200)
    expect(t.by("p2").map((a) => a.action.type)).toEqual(["pass", "give"])
    expect(t.game.getPlayerById("p1")?.hand).toHaveLength(1)
    expect(t.game.pending).toBeNull()
    expect(t.expires()).toBe(0)
  })

  it("retries a step that throws", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const t = botTurn(cycle(0.5), 1)
    t.fake.advance(900)
    expect(error).toHaveBeenCalledTimes(1)
    expect(t.acts).toEqual([])
    expect(t.fake.pending()).toBe(1)
    t.fake.advance(900)
    expect(t.by("p2")).toHaveLength(1)
    expect(t.by("p2")[0]?.at).toBe(1800)
  })

  it("does nothing once the game is over", () => {
    const t = botTurn()
    t.game.status = GAME_STATUS.FINISHED
    t.driver.schedule()
    expect(t.fake.pending()).toBe(0)
  })

  it("dispose cancels steps and the deadline timer", () => {
    const t = chambard(["p2"])
    playChambard(t.host)
    expect(t.fake.pending()).toBe(2)
    t.driver.dispose()
    expect(t.fake.pending()).toBe(0)
    t.fake.advance(60_000)
    expect(t.acts).toHaveLength(1)
    expect(t.expires()).toBe(0)
    t.driver.schedule()
    expect(t.fake.pending()).toBe(0)
    expect(t.driver.turnEndsAt).toBeNull()
  })

  it("logs and drops the step when the bot has no move", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(Bot.prototype, "decide").mockReturnValue(null)
    const t = botTurn()
    t.fake.advance(1200)
    expect(t.acts).toEqual([])
    expect(t.fake.pending()).toBe(0)
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0]?.[0])).toContain("p2")
    expect(String(error.mock.calls[0]?.[0])).toContain("1:turn:")
  })
})
