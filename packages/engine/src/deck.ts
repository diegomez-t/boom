import type { Card, CardKind } from "./cards.js"
import { MAX_PLAYERS, MIN_PLAYERS } from "./constants.js"

// Copies of each kind with 2-3 players (small) and with 4-7 players (medium);
// with 8-10 players, both.
type Counts = { small: number; medium: number }

const CAMELOTE_COUNTS: Counts = { small: 3, medium: 4 }

export const COMPOSITION: Record<Exclude<CardKind, "mega-petard">, Counts> = {
  "coupe-meche": { small: 3, medium: 7 },
  "patate-chaude": { small: 2, medium: 3 },
  "colis-piege": { small: 2, medium: 3 },
  planque: { small: 4, medium: 6 },
  "longue-vue": { small: 3, medium: 3 },
  "main-habile": { small: 2, medium: 4 },
  "grand-chambard": { small: 2, medium: 4 },
  "fond-de-caisse": { small: 3, medium: 4 },
  tribut: { small: 2, medium: 4 },
  contrordre: { small: 4, medium: 5 },
  "boulon-rouille": CAMELOTE_COUNTS,
  "bobine-de-fil": CAMELOTE_COUNTS,
  "allumette-mouillee": CAMELOTE_COUNTS,
  "bout-de-ficelle": CAMELOTE_COUNTS,
  "vieux-ressort": CAMELOTE_COUNTS,
  "fourre-tout": { small: 2, medium: 4 },
}

function assertPlayerCount(playerCount: number): void {
  if (
    !Number.isInteger(playerCount) ||
    playerCount < MIN_PLAYERS ||
    playerCount > MAX_PLAYERS
  ) {
    throw new RangeError(
      `playerCount must be an integer between ${MIN_PLAYERS} and ${MAX_PLAYERS}, got ${playerCount}`,
    )
  }
}

/** The cards (Méga-Pétards aside) used for this number of players. */
export function buildDeck(playerCount: number): Card[] {
  assertPlayerCount(playerCount)
  const useSmall = playerCount <= 3 || playerCount >= 8
  const useMedium = playerCount >= 4
  const cards: Card[] = []
  let next = 1
  const add = (kind: CardKind, n: number) => {
    for (let i = 0; i < n; i++) cards.push({ id: `c${next++}`, kind })
  }
  for (const [kind, counts] of Object.entries(COMPOSITION) as [
    Exclude<CardKind, "mega-petard">,
    Counts,
  ][]) {
    if (useSmall) add(kind, counts.small)
    if (useMedium) add(kind, counts.medium)
  }
  return cards
}

/** Every Coupe-Mèche of the box. */
export function allCoupeMeches(): Card[] {
  const { small, medium } = COMPOSITION["coupe-meche"]
  return Array.from({ length: small + medium }, (_, i) => ({
    id: `f${i + 1}`,
    kind: "coupe-meche" as const,
  }))
}

export function megaPetards(
  playerCount: number,
  count = playerCount - 1,
): Card[] {
  assertPlayerCount(playerCount)
  return Array.from({ length: count }, (_, i) => ({
    id: `m${i + 1}`,
    kind: "mega-petard" as const,
  }))
}
