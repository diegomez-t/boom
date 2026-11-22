// @vitest-environment happy-dom
import type { GameView, PendingView } from "@boom/engine"
import { describe, expect, it, vi } from "vitest"
import { CounterBanner } from "../components/game/CounterBanner"
import { button, click, mount } from "./dom"
import { card, gameView, withHand } from "./views"

type Window = Extract<PendingView, { type: "counter-window" }>

const window = (extra: Partial<Window> = {}): Window => ({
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

function show(pending: Window, view: GameView = armed) {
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

describe("CounterBanner", () => {
  it("tells the target what the play will do to them", async () => {
    const { root } = await show(window())
    expect(root.textContent).toContain(
      "Lina joue Colis Piégé sur toi : tu devras jouer 2 tours.",
    )
  })

  it("counts the turns the author still owed", async () => {
    const { root } = await show(window(), { ...armed, turnsOwed: 2 })
    expect(root.textContent).toContain("tu devras jouer 3 tours.")
  })

  it("says the play plainly to the others", async () => {
    const pending = window({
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
    const { root, onCounter, onPass } = await show(window())
    await click(button("Contrordre", root))
    expect(onCounter).toHaveBeenCalledWith("k1")
    await click(button("Laisser passer", root))
    expect(onPass).toHaveBeenCalled()
  })

  it("shows the window without buttons to whoever cannot react", async () => {
    const cases: [Window, GameView][] = [
      // No Contrordre in hand.
      [window(), gameView()],
      // Already let it pass.
      [window({ passed: ["me"] }), armed],
      // Not eligible (the last one to have played).
      [window({ eligible: ["lina", "hugo"] }), armed],
    ]
    for (const [pending, view] of cases) {
      const { root } = await show(pending, view)
      expect(root.textContent).toContain("Lina joue Colis Piégé sur toi")
      expect(root.querySelectorAll("button")).toHaveLength(0)
      root.remove()
    }
  })

  it("says who countered and whether the play stands", async () => {
    const cancelled = await show(window({ counters: ["hugo"] }))
    expect(cancelled.root.textContent).toContain(
      "Contrordre de Hugo : l'action sera annulée.",
    )
    cancelled.root.remove()
    const restored = await show(window({ counters: ["hugo", "lina"] }))
    expect(restored.root.textContent).toContain(
      "Contrordre de Lina : l'action aura lieu.",
    )
  })

  it("shows a ring countdown", async () => {
    const { root } = await show(window())
    expect(root.querySelector('[role="timer"] svg circle')).not.toBeNull()
  })
})
