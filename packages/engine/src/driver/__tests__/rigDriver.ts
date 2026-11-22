import { type Rig, rigGame } from "../../__tests__/helpers.js"
import type { GameAction } from "../../actions.js"
import type { Game } from "../../Game.js"
import type { Rng } from "../../rng.js"
import { type DriverHost, GameDriver } from "../GameDriver.js"
import type { Timers } from "../timers.js"
import { createFakeTimers } from "./fakeTimers.js"

type Act = { id: string; action: GameAction; at: number }

// Cycles through the given values, so delays stay predictable.
export function cycle(...values: number[]): Rng {
  let i = 0
  return () => values[i++ % values.length] as number
}

export type RigDriverOptions = {
  rng?: Rng
  timers?: (fake: ReturnType<typeof createFakeTimers>) => Timers
  failActs?: number
  // Replaces the host's expire (game.expire() then schedule()).
  expire?: (game: Game, driver: GameDriver) => void
}

// A game, a fake clock shared with it, and a host that records each action.
export function rigDriver(rig: Rig, options: RigDriverOptions = {}) {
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
      if (options.expire) {
        options.expire(game, driver)
        return
      }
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
