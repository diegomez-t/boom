import type { ClientToServerEvents, ServerToClientEvents } from "@boom/protocol"
import { io, type Socket } from "socket.io-client"
import { createServer, type ServerTiming } from "../app.js"

export type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>

export function startTestServer(timing?: Partial<ServerTiming>) {
  return createServer({ port: 0, webOrigin: "http://localhost:3000", timing })
}

export function connect(url: string): TestSocket {
  return io(url, { transports: ["websocket"], forceNew: true })
}

export function emitAck(socket: TestSocket, event: string, payload?: unknown) {
  // biome-ignore lint/suspicious/noExplicitAny: ack payloads are asserted per test
  return new Promise<any>((resolve) => {
    const args = payload === undefined ? [] : [payload]
    // biome-ignore lint/suspicious/noExplicitAny: event name is dynamic
    ;(socket as any).emit(event, ...args, resolve)
  })
}

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

export async function until(cond: () => boolean, ms = 5000) {
  const end = Date.now() + ms
  while (!cond()) {
    if (Date.now() > end) throw new Error("timeout")
    await sleep(5)
  }
}
