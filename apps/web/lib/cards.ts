import type { CardKind } from "@boom/engine"

/** Message key of a card's name. */
export function cardNameKey(kind: CardKind): string {
  return `cards.${kind}.name`
}

/** Message key of a card's effect, one short sentence from the rules. */
export function cardEffectKey(kind: CardKind): string {
  return `cards.${kind}.effect`
}
