import type { CardKind, CardView } from "@boom/engine"
import { describe, expect, it } from "vitest"
import { describeSelection } from "../lib/selection"

const hand = (...kinds: CardKind[]): CardView[] =>
  kinds.map((kind, index) => ({ id: `${kind}-${index}`, kind, spark: false }))

describe("describeSelection", () => {
  it("describeSelection covers every rule", () => {
    expect(describeSelection([])).toEqual({ kind: "none" })
    expect(describeSelection(hand("coupe-meche"))).toEqual({
      kind: "invalid",
      reason: "coupe-meche",
    })
    expect(describeSelection(hand("coupe-meche", "coupe-meche"))).toEqual({
      kind: "invalid",
      reason: "coupe-meche",
    })
    expect(describeSelection(hand("boulon-rouille"))).toEqual({
      kind: "invalid",
      reason: "no-effect",
    })
    expect(describeSelection(hand("boulon-rouille", "bobine-de-fil"))).toEqual({
      kind: "invalid",
      reason: "mixed",
    })
    expect(describeSelection(hand("contrordre"))).toEqual({
      kind: "invalid",
      reason: "lone-contrordre",
    })
    expect(
      describeSelection(hand("planque", "planque", "planque", "planque")),
    ).toEqual({ kind: "invalid", reason: "too-many" })
    expect(describeSelection(hand("grand-chambard"))).toEqual({
      kind: "play",
      effect: "grand-chambard",
      needsTarget: false,
      needsName: false,
    })
    expect(describeSelection(hand("colis-piege"))).toEqual({
      kind: "play",
      effect: "colis-piege",
      needsTarget: true,
      needsName: false,
    })
    expect(describeSelection(hand("planque", "planque"))).toEqual({
      kind: "play",
      effect: "pair",
      needsTarget: true,
      needsName: false,
    })
    expect(
      describeSelection(hand("fourre-tout", "fourre-tout", "vieux-ressort")),
    ).toEqual({
      kind: "play",
      effect: "brelan",
      needsTarget: true,
      needsName: true,
    })
  })

  it("a lone Fourre-Tout has no effect, two make no combination", () => {
    expect(describeSelection(hand("fourre-tout"))).toEqual({
      kind: "invalid",
      reason: "no-effect",
    })
    expect(describeSelection(hand("fourre-tout", "fourre-tout"))).toEqual({
      kind: "invalid",
      reason: "mixed",
    })
  })

  it("Tribut needs a target, Planque does not", () => {
    expect(describeSelection(hand("tribut"))).toMatchObject({
      needsTarget: true,
    })
    expect(describeSelection(hand("planque"))).toMatchObject({
      kind: "play",
      needsTarget: false,
    })
  })
})
