import { GameError } from "@boom/engine"
import type { Ack, ErrorCode } from "@boom/protocol"
import { ZodError, type ZodType } from "zod"

// Rejection raised by the server layer (as opposed to the game engine).
export class RoomError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code)
    this.name = "RoomError"
  }
}

// Runs fn on the validated payload and answers through ack. Every event
// handler goes through here so errors always map to an ErrorCode.
export function handle<T, R>(
  schema: ZodType<T> | null,
  fn: (payload: T) => R,
  ack: Ack<R>,
  raw?: unknown,
): void {
  let res: Parameters<Ack<R>>[0]
  try {
    const payload = schema ? schema.parse(raw) : (undefined as T)
    res = { ok: true, data: fn(payload) }
  } catch (error) {
    if (error instanceof ZodError) {
      res = { ok: false, code: "invalid-payload" }
    } else if (error instanceof GameError || error instanceof RoomError) {
      res = { ok: false, code: error.code }
    } else {
      console.error(error)
      res = { ok: false, code: "invalid-payload" }
    }
  }
  try {
    ack(res)
  } catch (error) {
    console.error(error)
  }
}
