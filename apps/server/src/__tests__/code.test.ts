import { CODE_ALPHABET } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { generateCode } from "../code.js"

describe("generateCode", () => {
  it("draws 6 letters of the alphabet, again while the code is taken", () => {
    const tried: string[] = []
    const code = generateCode((c) => {
      tried.push(c)
      return tried.length < 3
    })
    expect(tried).toHaveLength(3)
    expect(code).toBe(tried[2])
    for (const c of tried) {
      expect(c).toMatch(new RegExp(`^[${CODE_ALPHABET}]{6}$`))
    }
  })
})
