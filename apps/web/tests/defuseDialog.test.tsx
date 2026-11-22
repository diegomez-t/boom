// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest"
import { DefuseDialog } from "../components/game/DefuseDialog"
import { button, click, input, mount, unmount } from "./dom"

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

  it("presses one shortcut only when they point at the same place", async () => {
    const pressed = (root: HTMLElement) =>
      [...root.querySelectorAll("button[aria-pressed='true']")].map(
        (b) => b.textContent,
      )
    for (const count of [0, 1]) {
      const { root } = await show(count)
      expect(pressed(root), `reserve of ${count}`).toEqual(["dessus"])
      unmount(root)
    }
    const { root } = await show(1)
    await click(button("dessous", root))
    expect(pressed(root)).toEqual(["dessous"])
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

  it("closes the native dialog when it goes away, to give focus back", async () => {
    const { root } = await show(7)
    const dialog = root.querySelector("dialog") as HTMLDialogElement
    const close = vi.spyOn(dialog, "close")
    // Opened as a modal by the effect (happy-dom may not track it).
    dialog.setAttribute("open", "")
    unmount(root)
    expect(close).toHaveBeenCalled()
  })
})
