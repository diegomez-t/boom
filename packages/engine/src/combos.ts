import { type CardKind, isCamelote } from "./cards.js"
import type { PlayEffect } from "./pending.js"

const SINGLE_EFFECTS: readonly PlayEffect[] = [
  "patate-chaude",
  "colis-piege",
  "planque",
  "longue-vue",
  "main-habile",
  "grand-chambard",
  "fond-de-caisse",
  "tribut",
]

function isCombination(kinds: CardKind[]): boolean {
  if (kinds.some((k) => k === "coupe-meche" || k === "mega-petard")) {
    return false
  }
  const [first] = kinds
  if (kinds.every((k) => k === first)) return first !== "fourre-tout"
  // Fourre-Tout complete a set of one Camelote model, never replace it all.
  const real = kinds.filter((k) => k !== "fourre-tout")
  return real.every((k) => isCamelote(k) && k === real[0])
}

// What a play of these cards is, or null when it is not a valid play.
export function classifyPlay(kinds: CardKind[]): PlayEffect | null {
  if (kinds.length === 1) {
    const effect = kinds[0] as PlayEffect
    return SINGLE_EFFECTS.includes(effect) ? effect : null
  }
  if (kinds.length === 2) return isCombination(kinds) ? "pair" : null
  if (kinds.length === 3) return isCombination(kinds) ? "brelan" : null
  return null
}
