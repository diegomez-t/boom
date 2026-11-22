import type { GameView } from "@boom/engine"

/** Cards left to draw, bombs among them, and about one draw in how many explodes. */
export function drawOdds(view: GameView): {
  reserve: number
  megaLeft: number
  oneIn: number | null
} {
  const { reserveCount: reserve, megaLeft } = view
  const oneIn =
    megaLeft > 0 ? Math.max(1, Math.round(reserve / megaLeft)) : null
  return { reserve, megaLeft, oneIn }
}
