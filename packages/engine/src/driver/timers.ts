export type TimerHandle = unknown

// Injected time source and timers: the engine never touches the host's.
export type Timers = {
  now(): number
  set(fn: () => void, ms: number): TimerHandle
  clear(handle: TimerHandle): void
}
