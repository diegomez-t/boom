// @vitest-environment happy-dom
import type { GameView, PendingView } from "@boom/engine"
import { act, useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { CounterBanner } from "../components/game/CounterBanner"
import { button, click, mount } from "./dom"
import { card, gameView, withHand } from "./views"

type CounterWindow = Extract<PendingView, { type: "counter-window" }>

const counterWindow = (extra: Partial<CounterWindow> = {}): CounterWindow => ({
  type: "counter-window",
  play: {
    by: "lina",
    kinds: ["colis-piege"],
    effect: "colis-piege",
    targetId: "me",
  },
  counters: [],
  eligible: ["me", "hugo"],
  passed: [],
  endsAt: Date.now() + 3000,
  ...extra,
})

const armed = withHand(gameView(), [
  card("c1", "planque"),
  card("k1", "contrordre"),
])

function show(pending: CounterWindow, view: GameView = armed) {
  const onCounter = vi.fn()
  const onPass = vi.fn()
  return mount(
    <CounterBanner
      pending={pending}
      view={view}
      offset={0}
      onCounter={onCounter}
      onPass={onPass}
    />,
  ).then((root) => ({ root, onCounter, onPass }))
}

/** Opens and closes the window from the test, the banner staying mounted. */
let setWindow: (pending: CounterWindow | null) => void = () => {}
function Harness() {
  const [pending, setPending] = useState<CounterWindow | null>(null)
  setWindow = setPending
  return (
    <CounterBanner
      pending={pending}
      view={armed}
      offset={0}
      onCounter={() => {}}
      onPass={() => {}}
    />
  )
}

describe("CounterBanner", () => {
  it("keeps its live region mounted, so the first sentence is announced", async () => {
    const root = await mount(<Harness />)
    const live = root.querySelector("[aria-live]")
    expect(live?.textContent).toBe("")
    expect(root.querySelector("button")).toBeNull()

    await act(async () => setWindow(counterWindow()))
    expect(root.querySelector("[aria-live]")).toBe(live)
    expect(live?.textContent).toContain("Lina joue Colis Piégé sur toi")

    await act(async () => setWindow(null))
    expect(root.querySelector("[aria-live]")).toBe(live)
    expect(live?.textContent).toBe("")
  })

  it("tells the target what the play will do to them", async () => {
    const { root } = await show(counterWindow())
    expect(root.textContent).toContain(
      "Lina joue Colis Piégé sur toi : tu devras jouer 2 tours.",
    )
  })

  it("counts the turns the author still owed", async () => {
    const { root } = await show(counterWindow(), { ...armed, turnsOwed: 2 })
    expect(root.textContent).toContain("tu devras jouer 3 tours.")
  })

  it("says the play plainly to the others", async () => {
    const pending = counterWindow({
      play: {
        by: "lina",
        kinds: ["colis-piege"],
        effect: "colis-piege",
        targetId: "hugo",
      },
    })
    const { root } = await show(pending)
    expect(root.textContent).toContain("Lina joue Colis Piégé sur Hugo.")
  })

  it("offers Contrordre and Laisser passer when eligible with a Contrordre", async () => {
    const { root, onCounter, onPass } = await show(counterWindow())
    await click(button("Contrordre", root))
    expect(onCounter).toHaveBeenCalledWith("k1")
    await click(button("Laisser passer", root))
    expect(onPass).toHaveBeenCalled()
  })

  it("shows the window without buttons to whoever cannot react", async () => {
    const cases: [CounterWindow, GameView][] = [
      // No Contrordre in hand.
      [counterWindow(), gameView()],
      // Already let it pass.
      [counterWindow({ passed: ["me"] }), armed],
      // Not eligible (the last one to have played).
      [counterWindow({ eligible: ["lina", "hugo"] }), armed],
    ]
    for (const [pending, view] of cases) {
      const { root } = await show(pending, view)
      expect(root.textContent).toContain("Lina joue Colis Piégé sur toi")
      expect(root.querySelectorAll("button")).toHaveLength(0)
      root.remove()
    }
  })

  it("says who countered and whether the play stands", async () => {
    const cancelled = await show(counterWindow({ counters: ["hugo"] }))
    expect(cancelled.root.textContent).toContain(
      "Contrordre de Hugo : l'action sera annulée.",
    )
    cancelled.root.remove()
    const restored = await show(counterWindow({ counters: ["hugo", "lina"] }))
    expect(restored.root.textContent).toContain(
      "Contrordre de Lina : l'action aura lieu.",
    )
  })

  it("shows a ring countdown", async () => {
    const { root } = await show(counterWindow())
    expect(root.querySelector('[role="timer"] svg circle')).not.toBeNull()
  })
})
