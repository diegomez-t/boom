// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest"
import { DefuseDialog } from "../components/game/DefuseDialog"
import { button, click, input, mount } from "./dom"

function show(reserveCount: number) {
  const onPlace = vi.fn()
  return mount(
    <DefuseDialog
      reserveCount={reserveCount}
      endsAt={Date.now() + 30_000}
      totalMs={30_000}
      offset={0}
      onPlace={onPlace}
    />,
  ).then((root) => ({ root, onPlace }))
}

describe("DefuseDialog", () => {
  it("asks where the Méga-Pétard goes, with a slider from top to bottom", async () => {
    const { root } = await show(7)
    expect(root.textContent).toContain("Où remets-tu le Méga-Pétard ?")
    const slider = root.querySelector<HTMLInputElement>('input[type="range"]')
    expect(slider?.min).toBe("0")
    expect(slider?.max).toBe("7")
    expect(slider?.step).toBe("1")
  })

  it("places at 0, floor(n / 2) and n from the shortcuts", async () => {
    const { root, onPlace } = await show(7)
    const place = () => click(button("Replacer ici", root))
    await click(button("dessus", root))
    await place()
    await click(button("milieu", root))
    await place()
    await click(button("dessous", root))
    await place()
    expect(onPlace.mock.calls).toEqual([[0], [3], [7]])
  })

  it("places where the slider points", async () => {
    const { root, onPlace } = await show(7)
    const slider = root.querySelector('input[type="range"]') as HTMLInputElement
    await input(slider, "5")
    expect(slider.getAttribute("aria-valuetext")).toBe("Sous 5 cartes")
    await click(button("Replacer ici", root))
    expect(onPlace).toHaveBeenCalledWith(5)
  })

  it("cannot be dismissed without choosing", async () => {
    const { root } = await show(7)
    expect(button("Fermer", root)).toBeUndefined()
  })
})
