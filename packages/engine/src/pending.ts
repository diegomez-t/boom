import type { CameloteKind, CardKind } from "./cards.js"

export type PlayEffect =
  | Exclude<
      CardKind,
      "mega-petard" | "coupe-meche" | CameloteKind | "fourre-tout"
    >
  | "pair"
  | "brelan"

export type Play = {
  by: string
  cardIds: string[]
  kinds: CardKind[]
  effect: PlayEffect
  targetId?: string
  named?: CardKind
}

export type Pending =
  | {
      type: "counter-window"
      play: Play
      counters: string[]
      eligible: string[]
      passed: string[]
      endsAt: number
    }
  | { type: "tribute"; from: string; to: string; endsAt: number }
  | { type: "defuse"; playerId: string; endsAt: number }
  | { type: "reorder"; playerId: string; cardIds: string[] }
