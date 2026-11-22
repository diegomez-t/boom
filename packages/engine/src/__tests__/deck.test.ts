import { describe, expect, it } from "vitest"
import { CAMELOTES } from "../cards.js"
import { buildSeries, megaPetards } from "../deck.js"

const count = (cards: { kind: string }[], kind: string) =>
  cards.filter((c) => c.kind === kind).length

describe("buildSeries", () => {
  it("buildSeries sizes", () => {
    expect(buildSeries(2)).toHaveLength(44)
    expect(buildSeries(3)).toHaveLength(44)
    for (const n of [4, 5, 6, 7]) expect(buildSeries(n)).toHaveLength(67)
    for (const n of [8, 9, 10]) expect(buildSeries(n)).toHaveLength(111)
  })

  it("spark series only for 2-3 players", () => {
    expect(buildSeries(3).every((c) => c.spark)).toBe(true)
    expect(buildSeries(5).some((c) => c.spark)).toBe(false)
    expect(buildSeries(9).filter((c) => c.spark)).toHaveLength(44)
  })

  it("composition per kind", () => {
    const deck = buildSeries(10)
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
    expect(new Set(buildSeries(10).map((c) => c.id)).size).toBe(111)
  })

  it("is deterministic", () => {
    expect(buildSeries(4)).toEqual(buildSeries(4))
  })

  it("rejects invalid player counts", () => {
    expect(() => buildSeries(1)).toThrow()
    expect(() => buildSeries(11)).toThrow()
    expect(() => buildSeries(2.5)).toThrow()
  })
})

describe("megaPetards", () => {
  it("mega petards are players minus one", () => {
    expect(megaPetards(2)).toHaveLength(1)
    expect(megaPetards(10)).toHaveLength(9)
    expect(megaPetards(3).map((c) => c.id)).toEqual(["m1", "m2"])
    expect(
      megaPetards(3).every((c) => c.kind === "mega-petard" && !c.spark),
    ).toBe(true)
  })

  it("rejects invalid player counts", () => {
    expect(() => megaPetards(1)).toThrow()
    expect(() => megaPetards(11)).toThrow()
  })
})
