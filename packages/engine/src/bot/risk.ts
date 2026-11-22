import type { GameView } from "../view.js"

// Chance that the next card drawn from the top is a Méga-Pétard, as the
// viewer can tell: exact once the top is known, an average otherwise.
export function drawRisk(view: GameView): number {
  if (view.reserveCount === 0) return 0
  const top = view.peek?.[0]
  if (top) return top.kind === "mega-petard" ? 1 : 0
  return Math.min(1, view.megaLeft / view.reserveCount)
}
