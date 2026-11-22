import type { GameView } from "@boom/engine"
import { describe, expect, it } from "vitest"
import { drawOdds } from "../lib/risk"

const odds = (reserveCount: number, megaLeft: number) =>
  drawOdds({ reserveCount, megaLeft } as GameView)

describe("drawOdds", () => {
  it("says about one chance in N while there are at least 2 cards per bomb", () => {
    expect(odds(31, 2)).toEqual({
      reserve: 31,
      megaLeft: 2,
      certain: false,
      oneIn: 16,
      percent: null,
    })
  })

  it("gives a percentage below 2 cards per bomb", () => {
    expect(odds(4, 3)).toMatchObject({
      certain: false,
      oneIn: null,
      percent: 75,
    })
    expect(odds(3, 2)).toMatchObject({ oneIn: null, percent: 67 })
  })

  it("is certain only when every card left is a bomb", () => {
    expect(odds(3, 3)).toMatchObject({
      certain: true,
      oneIn: null,
      percent: null,
    })
  })

  it("has no risk without bombs", () => {
    expect(odds(5, 0)).toMatchObject({
      certain: false,
      oneIn: null,
      percent: null,
    })
  })
})
