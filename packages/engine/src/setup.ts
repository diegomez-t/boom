import type { Card } from "./cards.js"
import { HAND_DEAL } from "./constants.js"
import { buildSeries, megaPetards } from "./deck.js"
import { type Rng, shuffle } from "./rng.js"

/** Rules section 3, steps 1 to 6. `reserve[0]` is the top of the Reserve. */
export function setUpTable(
  playerCount: number,
  rng: Rng,
): { hands: Card[][]; reserve: Card[] } {
  const series = buildSeries(playerCount)
  const fuses = series.filter((c) => c.kind === "coupe-meche")
  const rest = series.filter((c) => c.kind !== "coupe-meche")
  const hands = Array.from({ length: playerCount }, (_, i) => [
    fuses[i] as Card,
  ])
  const deck = shuffle([...rest, ...fuses.slice(playerCount)], rng)
  for (const hand of hands) hand.push(...deck.splice(0, HAND_DEAL))
  const reserve = shuffle([...deck, ...megaPetards(playerCount)], rng)
  return { hands, reserve }
}
