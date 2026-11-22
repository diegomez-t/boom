// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest"
import { NamePicker } from "../components/game/NamePicker"
import { TargetPicker } from "../components/game/TargetPicker"
import { TributePicker } from "../components/game/TributePicker"
import { button, click, mount } from "./dom"
import { card, gameView } from "./views"

const choices = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>("[data-choices] button"),
]

describe("TargetPicker", () => {
  it("offers the others still in play, never me nor the eliminated", async () => {
    const onPick = vi.fn()
    const root = await mount(
      <TargetPicker
        players={gameView().players}
        viewerId="me"
        onPick={onPick}
        onCancel={() => {}}
      />,
    )
    const names = choices(root).map((b) => b.textContent)
    expect(names).toHaveLength(2)
    expect(names[0]).toContain("Lina")
    expect(names[0]).toContain("7 cartes")
    expect(names[1]).toContain("Hugo")
    await click(choices(root)[1])
    expect(onPick).toHaveBeenCalledWith("hugo")
  })

  it("cancels from its close button", async () => {
    const onCancel = vi.fn()
    const root = await mount(
      <TargetPicker
        players={gameView().players}
        viewerId="me"
        onPick={() => {}}
        onCancel={onCancel}
      />,
    )
    await click(button("Annuler", root))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe("NamePicker", () => {
  it("offers the 16 nameable kinds, never the Méga-Pétard", async () => {
    const onPick = vi.fn()
    const root = await mount(<NamePicker onPick={onPick} onCancel={() => {}} />)
    const names = choices(root).map((b) => b.textContent)
    expect(names).toHaveLength(16)
    expect(names).not.toContain("Méga-Pétard")
    expect(names).toContain("Coupe-Mèche")
    expect(names).toContain("Fourre-Tout")
    // Each choice shows the card's drawing, small.
    expect(choices(root)[0]?.querySelector("svg")).not.toBeNull()
    await click(button("Contrordre", root))
    expect(onPick).toHaveBeenCalledWith("contrordre")
  })
})

describe("TributePicker", () => {
  it("gives the chosen card to the player who asked", async () => {
    const onGive = vi.fn()
    const root = await mount(
      <TributePicker
        hand={[card("c1", "planque"), card("c2", "longue-vue")]}
        to="Lina"
        endsAt={Date.now() + 15_000}
        offset={0}
        onGive={onGive}
      />,
    )
    expect(root.textContent).toContain("Choisis la carte à donner à Lina.")
    expect(root.querySelector('[role="timer"]')).not.toBeNull()
    const give = button("Donner", root)
    expect(give?.disabled).toBe(true)
    await click(button("Longue-Vue", root))
    expect(give?.disabled).toBe(false)
    await click(give)
    expect(onGive).toHaveBeenCalledWith("c2")
  })
})
