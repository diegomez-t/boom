import type { ErrorCode } from "@boom/protocol"
import { describe, expect, it } from "vitest"
import { routing } from "../i18n/routing"
import en from "../messages/en.json"
import es from "../messages/es.json"
import fr from "../messages/fr.json"
import itMessages from "../messages/it.json"

function flatten(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix]
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key),
  )
}

const MESSAGES = { fr, en, es, it: itMessages }

describe("messages", () => {
  it("every routed locale has a messages file", () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...routing.locales].sort())
  })

  it.each(["en", "es", "it"] as const)(
    "%s has the same keys as fr",
    (locale) => {
      expect(flatten(MESSAGES[locale]).sort()).toEqual(flatten(fr).sort())
    },
  )
})

// One entry per ErrorCode: the compiler fails here when a code is added.
const ERROR_CODES = {
  "game-full": true,
  "game-started": true,
  "not-playing": true,
  "not-your-turn": true,
  "invalid-turn-state": true,
  "too-few-players": true,
  "too-many-players": true,
  "player-not-found": true,
  "card-not-in-hand": true,
  "invalid-combination": true,
  "invalid-target": true,
  "nothing-to-counter": true,
  "not-eligible": true,
  "invalid-position": true,
  "invalid-order": true,
  "deadline-not-reached": true,
  "invalid-payload": true,
  "rate-limited": true,
  "game-not-found": true,
  "not-host": true,
  "not-in-game": true,
  "session-required": true,
  "server-full": true,
} satisfies Record<ErrorCode, true>

describe("error messages", () => {
  it("has one text per error code, plus unknown", () => {
    expect(Object.keys(fr.errors).sort()).toEqual(
      [...Object.keys(ERROR_CODES), "unknown"].sort(),
    )
  })
})
