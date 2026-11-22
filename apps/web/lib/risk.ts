import type { GameView } from "@boom/engine"

export type DrawOdds = {
  reserve: number
  megaLeft: number
  /** Every card left is a Méga-Pétard. */
  certain: boolean
  /** About one draw in N explodes, while there are 2 cards or more per bomb. */
  oneIn: number | null
  /** Chance in % that the next draw explodes, below 2 cards per bomb. */
  percent: number | null
}

/** Cards left to draw, bombs among them, and how likely the next draw explodes. */
export function drawOdds(view: GameView): DrawOdds {
  const { reserveCount: reserve, megaLeft } = view
  const odds = { reserve, megaLeft, certain: false, oneIn: null, percent: null }
  if (megaLeft === 0) return odds
  if (reserve <= megaLeft) return { ...odds, certain: true }
  if (reserve / megaLeft >= 2) {
    return { ...odds, oneIn: Math.round(reserve / megaLeft) }
  }
  return { ...odds, percent: Math.round((100 * megaLeft) / reserve) }
}
