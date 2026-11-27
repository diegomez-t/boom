import type { Card, CardKind } from "./cards.js"
import { MAX_PLAYERS, MIN_PLAYERS } from "./constants.js"

type Counts = { spark: number; plain: number }

const CAMELOTE_COUNTS: Counts = { spark: 3, plain: 4 }

export const COMPOSITION: Record<Exclude<CardKind, "mega-petard">, Counts> = {
  "coupe-meche": { spark: 3, plain: 7 },
  "patate-chaude": { spark: 2, plain: 3 },
  "colis-piege": { spark: 2, plain: 3 },
  planque: { spark: 4, plain: 6 },
  "longue-vue": { spark: 3, plain: 3 },
  "main-habile": { spark: 2, plain: 4 },
  "grand-chambard": { spark: 2, plain: 4 },
  "fond-de-caisse": { spark: 3, plain: 4 },
  tribut: { spark: 2, plain: 4 },
  contrordre: { spark: 4, plain: 5 },
  "boulon-rouille": CAMELOTE_COUNTS,
  "bobine-de-fil": CAMELOTE_COUNTS,
  "allumette-mouillee": CAMELOTE_COUNTS,
  "bout-de-ficelle": CAMELOTE_COUNTS,
  "vieux-ressort": CAMELOTE_COUNTS,
  "fourre-tout": { spark: 2, plain: 4 },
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

export function buildSeries(playerCount: number): Card[] {
  assertPlayerCount(playerCount)
  const useSpark = playerCount <= 3 || playerCount >= 8
  const usePlain = playerCount >= 4
  const cards: Card[] = []
  let next = 1
  const add = (kind: CardKind, n: number, spark: boolean) => {
    for (let i = 0; i < n; i++) cards.push({ id: `c${next++}`, kind, spark })
  }
  for (const [kind, counts] of Object.entries(COMPOSITION) as [
    Exclude<CardKind, "mega-petard">,
    Counts,
  ][]) {
    if (useSpark) add(kind, counts.spark, true)
    if (usePlain) add(kind, counts.plain, false)
  }
  return cards
}

/** Every Coupe-Mèche of the box, both series. */
export function allCoupeMeches(): Card[] {
  const { spark, plain } = COMPOSITION["coupe-meche"]
  return Array.from({ length: spark + plain }, (_, i) => ({
    id: `f${i + 1}`,
    kind: "coupe-meche" as const,
    spark: i < spark,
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
    spark: false,
  }))
}
