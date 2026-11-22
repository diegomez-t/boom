// @vitest-environment happy-dom
import type { GameView } from "@boom/engine"
import type { RoomState } from "@boom/protocol"
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import OnlineGamePage from "../app/[locale]/game/[code]/page"
import type { GameConnection } from "../lib/connection/types"
import { mount } from "./dom"
import { gameView } from "./views"

const page = vi.hoisted(() => ({
  screen: null as null | { onGone?: (code: string) => void },
  router: { push: () => {}, replace: () => {} },
}))

const room: RoomState = {
  game: gameView({ code: "ABCDEF" }) as GameView,
  turnEndsAt: null,
  serverNow: Date.now(),
}
const connection = {
  playerId: "me",
  subscribe: (listener: (state: RoomState) => void) => {
    listener(room)
    return () => {}
  },
  dispose: () => {},
} as unknown as GameConnection

vi.mock("next/navigation", () => ({
  useParams: () => ({ code: "abcdef" }),
}))
vi.mock("@/i18n/navigation", () => ({ useRouter: () => page.router }))
vi.mock("@/lib/profile", () => ({
  loadProfile: () => ({ name: "Ana", avatar: "face-01" }),
  saveProfile: () => {},
}))
vi.mock("@/lib/connection/online", () => ({
  joinOnlineGame: async () => connection,
  onConnectionStatus: (listener: (status: string) => void) => {
    listener("online")
    return () => {}
  },
}))
vi.mock("@/components/game/GameScreen", () => ({
  GameScreen: (props: { onGone?: (code: string) => void }) => {
    page.screen = props
    return <p data-screen />
  },
}))
vi.mock("@/components/online/GameNotFound", () => ({
  GameNotFound: ({ code, reason }: { code: string; reason: string }) => (
    <p data-not-found>{`${code} ${reason}`}</p>
  ),
}))

describe("online game page", () => {
  it("a game or seat gone during play shows the game-not-found page", async () => {
    const root = await mount(<OnlineGamePage />)
    await act(async () => {})
    expect(root.querySelector("[data-screen]")).not.toBeNull()

    await act(async () => page.screen?.onGone?.("not-in-game"))
    expect(root.querySelector("[data-screen]")).toBeNull()
    expect(root.querySelector("[data-not-found]")?.textContent).toBe(
      "ABCDEF not-in-game",
    )
  })
})
