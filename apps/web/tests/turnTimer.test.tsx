// @vitest-environment happy-dom
import { act } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Countdown } from "../components/game/Countdown"
import { TurnTimer } from "../components/game/TurnTimer"
import { mount } from "./dom"

const NOW = 1_000_000

beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(NOW)
})
afterEach(() => {
  vi.restoreAllMocks()
})

/** Share of the ring still drawn, 0 to 100 (the circle's pathLength). */
const ring = (root: HTMLElement) =>
  Number(
    root
      .querySelector("circle[data-progress]")
      ?.getAttribute("stroke-dashoffset"),
  )

describe("TurnTimer", () => {
  it("stays hidden before the last 10 seconds", async () => {
    const root = await mount(<TurnTimer turnEndsAt={NOW + 20_000} offset={0} />)
    expect(root.innerHTML).toBe("")
  })

  it("stays hidden without a turn timer", async () => {
    const root = await mount(<TurnTimer turnEndsAt={null} offset={0} />)
    expect(root.innerHTML).toBe("")
  })

  it("shows a ring proportional to the time left", async () => {
    const root = await mount(<TurnTimer turnEndsAt={NOW + 5000} offset={0} />)
    // Half of 10 s left: half of the ring is gone.
    expect(ring(root)).toBe(50)
    expect(root.textContent).toContain("5")
  })

  it("reads the time on the server's clock", async () => {
    // The server is 3 s ahead: 2 s are left, not 5.
    const root = await mount(
      <TurnTimer turnEndsAt={NOW + 5000} offset={3000} />,
    )
    expect(ring(root)).toBe(80)
  })
})

describe("Countdown", () => {
  it("draws its progress with SVG attributes, never a style", async () => {
    const root = await mount(
      <Countdown endsAt={NOW + 750} offset={0} totalMs={3000} />,
    )
    expect(ring(root)).toBe(75)
    expect(root.innerHTML).not.toContain("style=")
    // Whole seconds, rounded up.
    expect(root.textContent).toContain("1")
  })

  it("updates every 100 ms", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })
    try {
      const root = await mount(
        <Countdown endsAt={NOW + 3000} offset={0} totalMs={3000} />,
      )
      expect(ring(root)).toBe(0)
      vi.spyOn(Date, "now").mockReturnValue(NOW + 1500)
      await act(async () => {
        vi.advanceTimersByTime(100)
      })
      expect(ring(root)).toBe(50)
    } finally {
      vi.useRealTimers()
    }
  })

  it("stops ticking once the time is up", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })
    try {
      await mount(<Countdown endsAt={NOW + 100} offset={0} totalMs={3000} />)
      expect(vi.getTimerCount()).toBe(1)
      vi.spyOn(Date, "now").mockReturnValue(NOW + 200)
      await act(async () => {
        vi.advanceTimersByTime(100)
      })
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it("does not tick at all for a time already up", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })
    try {
      await mount(<TurnTimer turnEndsAt={NOW - 50} offset={0} />)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})
