import type { Timers } from "../timers.js"

type Entry = { id: number; at: number; fn: () => void }

export type FakeTimers = Timers & {
  advance(ms: number): void
  pending(): number
}

// Manual clock. It drives the given clock object (the rigGame one), so the
// game and the driver read the same time.
export function createFakeTimers(
  clock: { now: number } = { now: 0 },
): FakeTimers {
  const entries = new Map<number, Entry>()
  let seq = 0
  return {
    now: () => clock.now,
    set(fn, ms) {
      seq += 1
      entries.set(seq, { id: seq, at: clock.now + Math.max(0, ms), fn })
      return seq
    },
    clear(handle) {
      entries.delete(handle as number)
    },
    pending: () => entries.size,
    advance(ms) {
      const target = clock.now + ms
      // Step by step: a timer set by a callback fires too if it is due.
      for (;;) {
        let next: Entry | undefined
        for (const entry of entries.values()) {
          if (entry.at <= target && (!next || entry.at < next.at)) next = entry
        }
        if (!next) break
        entries.delete(next.id)
        clock.now = next.at
        next.fn()
      }
      clock.now = target
    },
  }
}
