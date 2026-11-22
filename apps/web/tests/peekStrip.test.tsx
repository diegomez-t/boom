// @vitest-environment happy-dom
import { describe, expect, it } from "vitest"
import { PeekStrip } from "../components/game/PeekStrip"
import { mount } from "./dom"
import { card } from "./views"

describe("PeekStrip", () => {
  it("shows the top of the Réserve, top card first", async () => {
    const root = await mount(
      <PeekStrip
        cards={[card("a", "colis-piege"), card("b", "mega-petard")]}
      />,
    )
    expect(root.textContent).toContain("Le dessus de la Réserve")
    const names = [...root.querySelectorAll('li [role="img"]')].map((img) =>
      img.getAttribute("aria-label"),
    )
    expect(names).toEqual(["Colis Piégé", "Méga-Pétard"])
  })

  it("shows nothing for an empty peek", async () => {
    const root = await mount(<PeekStrip cards={[]} />)
    expect(root.innerHTML).toBe("")
  })
})
