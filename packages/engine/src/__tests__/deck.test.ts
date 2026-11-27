import { describe, expect, it } from "vitest"
import { CAMELOTES } from "../cards.js"
import { buildDeck, megaPetards } from "../deck.js"

const count = (cards: { kind: string }[], kind: string) =>
  cards.filter((c) => c.kind === kind).length

describe("buildDeck", () => {
  it("buildDeck sizes", () => {
    expect(buildDeck(2)).toHaveLength(44)
    expect(buildDeck(3)).toHaveLength(44)
    for (const n of [4, 5, 6, 7]) expect(buildDeck(n)).toHaveLength(67)
    for (const n of [8, 9, 10]) expect(buildDeck(n)).toHaveLength(111)
  })

  it("composition per kind", () => {
    const deck = buildDeck(10)
    const expected: Record<string, number> = {
      "coupe-meche": 10,
      "patate-chaude": 5,
      "colis-piege": 5,
      planque: 10,
      "longue-vue": 6,
      "main-habile": 6,
      "grand-chambard": 6,
      "fond-de-caisse": 7,
      tribut: 6,
      contrordre: 9,
      "fourre-tout": 6,
      "mega-petard": 0,
    }
    for (const [kind, n] of Object.entries(expected))
      expect(count(deck, kind)).toBe(n)
    for (const kind of CAMELOTES) expect(count(deck, kind)).toBe(7)
  })

  it("ids are unique", () => {
    expect(new Set(buildDeck(10).map((c) => c.id)).size).toBe(111)
  })

  it("is deterministic", () => {
    expect(buildDeck(4)).toEqual(buildDeck(4))
  })

  it("rejects invalid player counts", () => {
    expect(() => buildDeck(1)).toThrow()
    expect(() => buildDeck(11)).toThrow()
    expect(() => buildDeck(2.5)).toThrow()
  })
})

describe("megaPetards", () => {
  it("mega petards are players minus one", () => {
    expect(megaPetards(2)).toHaveLength(1)
    expect(megaPetards(10)).toHaveLength(9)
    expect(megaPetards(3).map((c) => c.id)).toEqual(["m1", "m2"])
    expect(megaPetards(3).every((c) => c.kind === "mega-petard")).toBe(true)
  })

  it("rejects invalid player counts", () => {
    expect(() => megaPetards(1)).toThrow()
    expect(() => megaPetards(11)).toThrow()
  })
})
