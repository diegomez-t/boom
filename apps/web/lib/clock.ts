import type { RoomState } from "@boom/protocol"

/** How far the server's clock is ahead of ours when the state arrived. */
export function clockOffset(state: RoomState, receivedAt: number): number {
  return state.serverNow - receivedAt
}

/** Time left before a server date, read on our clock; never negative. */
export function remainingMs(
  endsAt: number,
  offset: number,
  now: number = Date.now(),
): number {
  return Math.max(0, endsAt - (now + offset))
}
