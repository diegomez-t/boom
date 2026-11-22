// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest"
import { GameOverDialog } from "../components/game/GameOverDialog"
import { button, click, mount } from "./dom"
import { gameView } from "./views"

const over = gameView({
  status: "finished",
  currentPlayerId: null,
  winnerId: "lina",
  // Zoé first, then me, then Hugo: Hugo lasted longest after Lina.
  eliminationOrder: ["zoe", "me", "hugo"],
})

describe("GameOverDialog", () => {
  it("names the winner, then ranks in reverse order of elimination", async () => {
    const root = await mount(
      <GameOverDialog
        view={over}
        canReplay
        onReplay={() => {}}
        onHome={() => {}}
      />,
    )
    expect(root.textContent).toContain("Lina gagne la partie !")
    const ranks = [...root.querySelectorAll("[data-ranking] li")].map(
      (li) => li.textContent,
    )
    expect(ranks).toEqual(["Lina", "Hugo", "Ana (toi)", "Zoé"])
  })

  it("says so when I win", async () => {
    const root = await mount(
      <GameOverDialog
        view={{ ...over, winnerId: "me", eliminationOrder: ["zoe", "lina"] }}
        canReplay
        onReplay={() => {}}
        onHome={() => {}}
      />,
    )
    expect(root.textContent).toContain("Tu gagnes la partie !")
  })

  it("lets the host replay", async () => {
    const onReplay = vi.fn()
    const onHome = vi.fn()
    const root = await mount(
      <GameOverDialog
        view={over}
        canReplay
        onReplay={onReplay}
        onHome={onHome}
      />,
    )
    expect(root.textContent).not.toContain("En attente de l'hôte")
    await click(button("Rejouer", root))
    expect(onReplay).toHaveBeenCalled()
    await click(button("Retour à l'accueil", root))
    expect(onHome).toHaveBeenCalled()
  })

  it("makes the others wait for the host", async () => {
    const root = await mount(
      <GameOverDialog
        view={over}
        canReplay={false}
        onReplay={() => {}}
        onHome={() => {}}
      />,
    )
    expect(button("Rejouer", root)).toBeUndefined()
    expect(root.textContent).toContain("En attente de l'hôte…")
  })
})
