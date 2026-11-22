import {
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
