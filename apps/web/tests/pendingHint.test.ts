import type { GameView, PendingView } from "@boom/engine"
import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"
import type { Translate } from "../lib/logText"
import { pendingHint } from "../lib/pendingHint"
import fr from "../messages/fr.json"
import { gameView } from "./views"

const translator = createTranslator({ locale: "fr", messages: fr })
const t: Translate = (key, values) => translator(key as never, values as never)

const hint = (pending: PendingView): string =>
  pendingHint({ ...gameView(), pending } as GameView, t)

describe("pendingHint", () => {
  it("says nothing without a pending action", () => {
    expect(pendingHint(gameView(), t)).toBe("")
  })

  it("Tribut: nothing for the giver, who has the dialog", () => {
    expect(hint({ type: "tribute", from: "me", to: "lina", endsAt: 0 })).toBe(
      "",
    )
  })

  it("Tribut: the receiver learns who is choosing", () => {
    expect(hint({ type: "tribute", from: "lina", to: "me", endsAt: 0 })).toBe(
      "Lina choisit la carte à te donner…",
    )
  })

  it("Tribut: the others learn who gives to whom, never the card", () => {
    expect(hint({ type: "tribute", from: "lina", to: "hugo", endsAt: 0 })).toBe(
      "Lina choisit la carte à donner à Hugo…",
    )
  })

  it("Main Habile: only who is reordering", () => {
    expect(hint({ type: "reorder", playerId: "me" })).toBe("")
    expect(hint({ type: "reorder", playerId: "hugo" })).toBe(
      "Hugo remet le dessus de la Réserve dans l'ordre…",
    )
  })

  it("Coupe-Mèche: only who is placing the bomb", () => {
    expect(hint({ type: "defuse", playerId: "me", endsAt: 0 })).toBe("")
    expect(hint({ type: "defuse", playerId: "lina", endsAt: 0 })).toBe(
      "Lina choisit où replacer le Méga-Pétard…",
    )
  })
})
