import {
  type CardKind,
  type CardView,
  classifyPlay,
  isCamelote,
  type PlayEffect,
} from "@boom/engine"

export type InvalidReason =
  | "coupe-meche"
  | "no-effect"
  | "mixed"
  | "lone-contrordre"
  | "too-many"

export type Selection =
  | { kind: "none" }
  | { kind: "invalid"; reason: InvalidReason }
  | {
      kind: "play"
      effect: PlayEffect
      needsTarget: boolean
      needsName: boolean
    }

const TARGETED: readonly PlayEffect[] = [
  "colis-piege",
  "tribut",
  "pair",
  "brelan",
]

/** What the selected cards would do if played on one's turn, or why not. */
export function describeSelection(cards: CardView[]): Selection {
  if (cards.length === 0) return { kind: "none" }
  const kinds = cards.map((card) => card.kind)
  // A Coupe-Mèche only answers a Méga-Pétard just drawn.
  if (kinds.includes("coupe-meche")) {
    return { kind: "invalid", reason: "coupe-meche" }
  }
  if (kinds.length > 3) return { kind: "invalid", reason: "too-many" }
  const [first] = kinds
  if (kinds.length === 1 && first === "contrordre") {
    return { kind: "invalid", reason: "lone-contrordre" }
  }
  if (
    kinds.length === 1 &&
    first &&
    (isCamelote(first) || first === "fourre-tout")
  ) {
    return { kind: "invalid", reason: "no-effect" }
  }
  const effect = classifyPlay(kinds)
  if (!effect) return { kind: "invalid", reason: "mixed" }
  return {
    kind: "play",
    effect,
    needsTarget: TARGETED.includes(effect),
    needsName: effect === "brelan",
  }
}

/** Whether these cards could still be (or grow into) one play together. */
function fitTogether(kinds: CardKind[]): boolean {
  if (kinds.length > 3) return false
  const real = kinds.filter((kind) => kind !== "fourre-tout")
  const [first] = real
  if (!first) return true
  if (!real.every((kind) => kind === first)) return false
  // A Fourre-Tout only stands in for a Camelote.
  return real.length === kinds.length || isCamelote(first)
}

/**
 * The selection after a tap on a card: off if it was on; added if it can
 * still make a Paire or a Brelan with the others; otherwise it alone.
 */
export function nextSelection(
  hand: CardView[],
  selected: string[],
  cardId: string,
): string[] {
  const kept = selected.filter((id) => hand.some((card) => card.id === id))
  if (kept.includes(cardId)) return kept.filter((id) => id !== cardId)
  const kindOf = (id: string) => hand.find((card) => card.id === id)?.kind
  const kinds = [...kept, cardId].map(kindOf)
  if (kinds.some((kind) => !kind)) return [cardId]
  return fitTogether(kinds as CardKind[]) ? [...kept, cardId] : [cardId]
}
