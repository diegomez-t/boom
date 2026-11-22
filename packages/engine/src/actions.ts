import type { CardKind } from "./cards.js"

export type GameAction =
  | { type: "play"; cardIds: string[]; targetId?: string; named?: CardKind }
  | { type: "draw" }
  | { type: "counter"; cardId: string }
  | { type: "pass" }
  | { type: "give"; cardId: string }
  | { type: "place"; position: number } // 0 = top of the reserve, reserve.length = bottom
  | { type: "reorder"; order: string[] } // ids, top to bottom
