import { describe, expect, it } from "vitest"
import { cryptoRng, nodeTimers } from "../random.js"

describe("cryptoRng", () => {
  it("draws numbers in [0, 1[ that are not all equal", () => {
    const draws = Array.from({ length: 1000 }, cryptoRng)
    expect(draws.every((n) => n >= 0 && n < 1)).toBe(true)
    expect(new Set(draws).size).toBeGreaterThan(990)
  })
})

describe("nodeTimers", () => {
  it("runs a timer, and a cleared one never fires", async () => {
    const fired: string[] = []
    nodeTimers.set(() => fired.push("kept"), 5)
    nodeTimers.clear(nodeTimers.set(() => fired.push("cleared"), 5))
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(fired).toEqual(["kept"])
    expect(Math.abs(nodeTimers.now() - Date.now())).toBeLessThan(50)
  })
})
