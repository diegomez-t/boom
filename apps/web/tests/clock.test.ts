import type { RoomState } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { clockOffset, remainingMs } from "../lib/clock"

describe("clock skew", () => {
  it("countdowns follow the server clock, not the client's", () => {
    // The client's clock runs 2 s ahead of the server's.
    const serverNow = 100_000
    const clientNow = serverNow + 2000
    const state = { serverNow } as RoomState
    const offset = clockOffset(state, clientNow)
    expect(offset).toBe(-2000)
    // The server says the turn ends in 10 s.
    const endsAt = serverNow + 10_000
    expect(remainingMs(endsAt, offset, clientNow)).toBe(10_000)
    // A naive read on the client's clock would be 2 s short.
    expect(endsAt - clientNow).toBe(8000)
  })

  it("never goes negative", () => {
    expect(remainingMs(1000, 0, 5000)).toBe(0)
  })
})
