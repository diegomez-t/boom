import { describe, expect, it } from "vitest"
import { pickIndex, shuffle } from "../rng.js"

describe("shuffle", () => {
  it("keeps the same elements", () => {
    const input = [1, 2, 3, 4, 5, 6]
    expect([...shuffle(input, Math.random)].sort()).toEqual(input)
  })

  it("does not mutate the input", () => {
    const input = [1, 2, 3, 4]
    shuffle(input, Math.random)
    expect(input).toEqual([1, 2, 3, 4])
  })

  it("is deterministic with a fixed rng", () => {
    const a = shuffle([1, 2, 3, 4, 5], () => 0)
    const b = shuffle([1, 2, 3, 4, 5], () => 0)
    expect(a).toEqual(b)
    expect(a).toEqual([2, 3, 4, 5, 1])
  })

  it("handles empty input", () => {
    expect(shuffle([], () => 0)).toEqual([])
  })
})

describe("pickIndex", () => {
  it("picks within bounds", () => {
    expect(pickIndex(5, () => 0.99)).toBe(4)
    expect(pickIndex(5, () => 0)).toBe(0)
  })

  it("clamps rng values of 1 or more", () => {
    expect(pickIndex(5, () => 1)).toBe(4)
  })
})
