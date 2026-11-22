import { io } from "socket.io-client"
import { afterEach, describe, expect, it } from "vitest"
import { createServer } from "../app.js"

let server: Awaited<ReturnType<typeof createServer>> | undefined

afterEach(async () => {
  await server?.close()
  server = undefined
})

/** Whether a websocket opened from `origin` is accepted. */
async function connects(origin: string) {
  if (!server) throw new Error("no server")
  const socket = io(server.url, {
    transports: ["websocket"],
    forceNew: true,
    reconnection: false,
    extraHeaders: { origin },
  })
  const ok = await new Promise<boolean>((resolve) => {
    socket.on("connect", () => resolve(true))
    socket.on("connect_error", () => resolve(false))
  })
  socket.disconnect()
  return ok
}

describe("WEB_ORIGIN", () => {
  it("accepts every origin of a comma-separated list, and only those", async () => {
    server = await createServer({
      port: 0,
      webOrigin: "https://boom.example, https://play.example/",
    })
    expect(await connects("https://boom.example")).toBe(true)
    expect(await connects("https://play.example")).toBe(true)
    expect(await connects("https://evil.example")).toBe(false)
  })
})
