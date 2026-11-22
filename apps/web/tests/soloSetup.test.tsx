// @vitest-environment happy-dom
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import { SoloSetup } from "../components/solo/SoloSetup"
import { button, click, mount } from "./dom"

const local = vi.hoisted(() => ({
  createLocalConnection: vi.fn(),
  hasSoloSave: () => false,
  router: { push: () => {}, replace: () => {} },
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: Record<string, unknown>) => (
    <a href={href as string}>{children as React.ReactNode}</a>
  ),
  usePathname: () => "/solo",
  // Stable, as the real router is: the page's effect depends on it.
  useRouter: () => local.router,
}))
vi.mock("@/lib/profile", () => ({
  loadProfile: () => ({ name: "Ana", avatar: "face-01" }),
  saveProfile: () => {},
}))
vi.mock("@/lib/connection/local", () => ({
  createLocalConnection: local.createLocalConnection,
  hasSoloSave: local.hasSoloSave,
  resumeLocalConnection: () => null,
}))
vi.mock("@/components/game/GameScreen", () => ({ GameScreen: () => null }))

describe("SoloSetup", () => {
  it("seats every bot: 9 bots make a table of 10", async () => {
    local.createLocalConnection.mockReturnValue({ dispose: () => {} })
    const root = await mount(<SoloSetup />)
    await act(async () => {})
    expect(root.querySelector("output")?.textContent).toBe("3")
    for (let i = 0; i < 6; i++) await click(button("Ajouter un bot", root))
    expect(root.querySelector("output")?.textContent).toBe("9")
    expect(button("Ajouter un bot", root)?.disabled).toBe(true)
    await click(button("Commencer", root))
    expect(local.createLocalConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        botCount: 9,
        settings: expect.objectContaining({ maxPlayers: 10 }),
      }),
    )
  })
})
