// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest"
import { ReorderDialog } from "../components/game/ReorderDialog"
import { button, click, mount } from "./dom"
import { card } from "./views"

const cards = [
  card("a", "planque"),
  card("b", "tribut"),
  card("c", "longue-vue"),
]

const order = (root: HTMLElement) =>
  [...root.querySelectorAll("[data-row]")].map((row) =>
    row.getAttribute("data-row"),
  )

describe("ReorderDialog", () => {
  it("moves cards up and down, then sends the order top to bottom", async () => {
    const onReorder = vi.fn()
    const root = await mount(
      <ReorderDialog cards={cards} onReorder={onReorder} />,
    )
    expect(order(root)).toEqual(["a", "b", "c"])
    await click(button("Descendre Planque", root))
    expect(order(root)).toEqual(["b", "a", "c"])
    await click(button("Monter Longue-Vue", root))
    expect(order(root)).toEqual(["b", "c", "a"])
    await click(button("Valider l'ordre", root))
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "a"])
  })

  it("cannot move past the ends", async () => {
    const root = await mount(
      <ReorderDialog cards={cards} onReorder={() => {}} />,
    )
    expect(button("Monter Planque", root)?.disabled).toBe(true)
    expect(button("Descendre Longue-Vue", root)?.disabled).toBe(true)
    expect(button("Descendre Planque", root)?.disabled).toBe(false)
  })

  it("keeps focus on a usable button after a move to an end", async () => {
    const root = await mount(
      <ReorderDialog cards={cards} onReorder={() => {}} />,
    )
    const up = button("Monter Tribut", root) as HTMLButtonElement
    up.focus()
    await click(up)
    expect(order(root)).toEqual(["b", "a", "c"])
    expect(document.activeElement).toBe(button("Descendre Tribut", root))
  })
})
