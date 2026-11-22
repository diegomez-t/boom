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
  return relabel(hands, reserve, rng)
}

// The deck ids follow the composition (and "m…" for Méga-Pétards): every card
// gets an id from one shuffled space so that an id says nothing of its kind.
function relabel(
  hands: Card[][],
  reserve: Card[],
  rng: Rng,
): { hands: Card[][]; reserve: Card[] } {
  const total = hands.reduce((n, h) => n + h.length, reserve.length)
  const ids = shuffle(
    Array.from({ length: total }, (_, i) => `k${i + 1}`),
    rng,
  )
  let next = 0
  const label = (card: Card): Card => ({ ...card, id: ids[next++] as string })
  return { hands: hands.map((h) => h.map(label)), reserve: reserve.map(label) }
}
