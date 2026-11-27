import type { Card } from "./cards.js"
import { HAND_DEAL, MEGA_PETARDS_IN_BOX } from "./constants.js"
import { allCoupeMeches, buildSeries, megaPetards } from "./deck.js"
import { type Rng, shuffle } from "./rng.js"
import type { DeckMode } from "./Settings.js"

/** How many Méga-Pétards go into the Réserve. */
export function megaCount(playerCount: number, mode: DeckMode): number {
  return mode === "expeditive" ? MEGA_PETARDS_IN_BOX : playerCount - 1
}

/**
 * Rules section 3, steps 1 to 6. `reserve[0]` is the top of the Reserve.
 * Every player starts with exactly one Coupe-Mèche. Classic: the others stay
 * in the box, so none can be drawn. Expeditive: they go into the Réserve
 * after the deal, with every Méga-Pétard of the box.
 */
export function setUpTable(
  playerCount: number,
  rng: Rng,
  mode: DeckMode = "classic",
): { hands: Card[][]; reserve: Card[] } {
  const series = buildSeries(playerCount)
  const rest = series.filter((c) => c.kind !== "coupe-meche")
  // The series' own Coupe-Mèches first, then the rest of the box.
  const own = series.filter((c) => c.kind === "coupe-meche")
  const fuses = [
    ...own,
    ...allCoupeMeches().filter((f) => !own.some((c) => c.spark === f.spark)),
  ]
  const hands = Array.from({ length: playerCount }, (_, i) => [
    fuses[i] as Card,
  ])
  const deck = shuffle(rest, rng)
  for (const hand of hands) hand.push(...deck.splice(0, HAND_DEAL))
  // Added after the deal, like the Méga-Pétards: no hand gets a second one.
  const extraFuses = mode === "expeditive" ? fuses.slice(playerCount) : []
  const megas = megaPetards(playerCount, megaCount(playerCount, mode))
  const reserve = shuffle([...deck, ...extraFuses, ...megas], rng)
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
