import type { Rng, Timers } from "@boom/engine"

/** Uniform in [0, 1) from the browser's (or Node's) crypto source. */
export const webRng: Rng = () => {
  const [value] = crypto.getRandomValues(new Uint32Array(1))
  return (value ?? 0) / 2 ** 32
}

// The globals are read at call time so test fake timers apply.
export const browserTimers: Timers = {
  now: () => Date.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}
