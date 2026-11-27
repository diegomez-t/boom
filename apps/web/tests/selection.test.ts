import type { CardKind, CardView } from "@boom/engine"
import { describe, expect, it } from "vitest"
import { describeSelection, nextSelection } from "../lib/selection"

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

describe("nextSelection", () => {
  const cards = hand(
    "boulon-rouille",
    "boulon-rouille",
    "bobine-de-fil",
    "fourre-tout",
    "planque",
    "planque",
    "boulon-rouille",
    "boulon-rouille",
  )
  const id = (i: number) => cards[i]?.id as string

  it("adds a card that can still make a Paire or a Brelan", () => {
    expect(nextSelection(cards, [id(0)], id(1))).toEqual([id(0), id(1)])
    expect(nextSelection(cards, [id(0)], id(3))).toEqual([id(0), id(3)])
    expect(nextSelection(cards, [id(4)], id(5))).toEqual([id(4), id(5)])
  })

  it("starts over from a card that does not match", () => {
    expect(nextSelection(cards, [id(0)], id(2))).toEqual([id(2)])
    expect(nextSelection(cards, [id(0), id(1)], id(4))).toEqual([id(4)])
    // A Fourre-Tout only goes with Camelotes.
    expect(nextSelection(cards, [id(4)], id(3))).toEqual([id(3)])
    expect(nextSelection(cards, [id(3)], id(4))).toEqual([id(4)])
  })

  it("never holds more than three cards", () => {
    expect(nextSelection(cards, [id(0), id(1), id(6)], id(7))).toEqual([id(7)])
  })

  it("takes a chosen card off", () => {
    expect(nextSelection(cards, [id(0), id(1)], id(1))).toEqual([id(0)])
  })
})
