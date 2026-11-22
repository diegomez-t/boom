import { describe, expect, it } from "vitest"
import { readJson, writeJson } from "../lib/storage"

function fakeStorage(overrides: Partial<Storage> = {}): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
    ...overrides,
  }
}

const asNumber = (v: unknown) => (typeof v === "number" ? v : null)

describe("storage", () => {
  it("round-trips a valid value", () => {
    const s = fakeStorage()
    writeJson("k", 5, s)
    expect(readJson("k", asNumber, s)).toBe(5)
  })

  it("returns null when absent or rejected by parse", () => {
    const s = fakeStorage()
    expect(readJson("k", asNumber, s)).toBeNull()
    writeJson("k", "text", s)
    expect(readJson("k", asNumber, s)).toBeNull()
  })

  it("readJson returns null for invalid JSON", () => {
    const s = fakeStorage()
    s.setItem("k", "{nope")
    expect(readJson("k", asNumber, s)).toBeNull()
  })

  it("returns null when storage.getItem throws", () => {
    const s = fakeStorage({
      getItem: () => {
        throw new Error("denied")
      },
    })
    expect(readJson("k", asNumber, s)).toBeNull()
  })

  it("writeJson swallows setItem errors", () => {
    const s = fakeStorage({
      setItem: () => {
        throw new Error("quota")
      },
    })
    expect(() => writeJson("k", 1, s)).not.toThrow()
  })
})
