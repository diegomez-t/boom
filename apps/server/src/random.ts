import { randomInt } from "node:crypto"
import type { Rng, Timers } from "@boom/engine"

// randomInt accepts a range of at most 2^48 - 1 values: draw one of them and
// divide by the range, which keeps the result in [0, 1[.
const RANGE = 2 ** 48 - 1

export const cryptoRng: Rng = () => randomInt(0, RANGE) / RANGE

export const nodeTimers: Timers = {
  // Read at each call, so a clock installed later (tests) is seen.
  now: () => Date.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as NodeJS.Timeout),
}
