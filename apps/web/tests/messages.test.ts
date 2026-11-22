import type { ErrorCode } from "@boom/protocol"
import {
  type MessageFormatElement,
  parse,
  TYPE,
} from "@formatjs/icu-messageformat-parser"
import { describe, expect, it } from "vitest"
import { routing } from "../i18n/routing"
import en from "../messages/en.json"
import es from "../messages/es.json"
import fr from "../messages/fr.json"
import itMessages from "../messages/it.json"

type Leaf = [key: string, value: string]

function leaves(value: unknown, prefix = ""): Leaf[] {
  if (typeof value === "string") return [[prefix, value]]
  if (typeof value !== "object" || value === null) return [[prefix, ""]]
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, prefix ? `${prefix}.${key}` : key),
  )
}

function flatten(value: unknown): string[] {
  return leaves(value).map(([key]) => key)
}

const MESSAGES = { fr, en, es, it: itMessages }
const TRANSLATIONS = ["en", "es", "it"] as const
const FR = new Map(leaves(fr))

/**
 * What a message needs from the code, read with the ICU parser (the one
 * next-intl uses): `{name}` arguments, `<tag>` rich tags and, for each
 * plural or select, its arms. A quote that swallows a placeholder (`'{card}`)
 * makes it vanish here too.
 */
function shape(message: string): string[] {
  const found: string[] = []
  const walk = (elements: MessageFormatElement[]) => {
    for (const element of elements) {
      if (element.type === TYPE.argument || element.type === TYPE.number) {
        found.push(`{${element.value}}`)
      } else if (element.type === TYPE.plural || element.type === TYPE.select) {
        const arms = Object.keys(element.options).sort().join("|")
        found.push(`{${element.value}: ${arms}}`)
        for (const option of Object.values(element.options)) walk(option.value)
      } else if (element.type === TYPE.tag) {
        found.push(`<${element.value}>`)
        walk(element.children)
      }
    }
  }
  walk(parse(message))
  return found.sort()
}

/** Plural arms a language may use: its CLDR categories, or an exact `=n`. */
function pluralArms(message: string): string[] {
  const arms: string[] = []
  const walk = (elements: MessageFormatElement[]) => {
    for (const element of elements) {
      if (element.type === TYPE.plural) {
        arms.push(...Object.keys(element.options))
        for (const option of Object.values(element.options)) walk(option.value)
      } else if (element.type === TYPE.select) {
        for (const option of Object.values(element.options)) walk(option.value)
      } else if (element.type === TYPE.tag) {
        walk(element.children)
      }
    }
  }
  walk(parse(message))
  return arms
}

/**
 * Texts that read the same in French and in a translation: the brand, words
 * spelt the same in both languages, the seconds symbol and the host's street
 * address. Anything else equal to the French is a sentence left untranslated.
 */
const SAME_AS_FRENCH = new Set([
  "Boom",
  "Avatar",
  "Bot",
  "bot",
  "FAQ",
  "Actions",
  "Code",
  "Contact",
  "Situation",
  "Table",
  "{seconds} s",
  "8 rue de la Ville l'Évêque, 75008 Paris, France",
])

/** No word in it: numbers, symbols, placeholders and tags only. */
const wordless = (value: string) =>
  !/\p{L}/u.test(value.replace(/\{\w+\}/g, "").replace(/<\/?\w+>/g, ""))

/** Journal and Contrordre sentences that name a card, cut around `{card}`. */
const CARD_SENTENCES = [
  "game.log.played",
  "game.log.playedOn",
  "game.log.pair",
  "game.log.brelan",
  "game.log.brelanUnnamed",
  "game.log.countered",
  "game.log.defused",
  "game.log.exploded",
  "game.log.takenCard",
  "game.counter.play",
  "game.counter.playOn",
  "game.counter.pair",
  "game.counter.brelan",
]

describe("messages", () => {
  it("every routed locale has a messages file", () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...routing.locales].sort())
  })

  it.each(TRANSLATIONS)("%s has the same keys as fr", (locale) => {
    expect(flatten(MESSAGES[locale]).sort()).toEqual(flatten(fr).sort())
  })

  it.each(Object.keys(MESSAGES) as (keyof typeof MESSAGES)[])(
    "%s has no empty text",
    (locale) => {
      const empty = leaves(MESSAGES[locale])
        .filter(([, value]) => value.trim() === "")
        .map(([key]) => key)
      expect(empty).toEqual([])
    },
  )

  it.each(TRANSLATIONS)(
    "every locale keeps the same placeholders (%s)",
    (locale) => {
      const different = leaves(MESSAGES[locale]).flatMap(([key, value]) => {
        const expected = shape(FR.get(key) ?? "")
        const actual = shape(value)
        return JSON.stringify(actual) === JSON.stringify(expected)
          ? []
          : [{ key, expected, actual }]
      })
      expect(different).toEqual([])
    },
  )

  it.each(Object.keys(MESSAGES) as (keyof typeof MESSAGES)[])(
    "%s uses only its own plural categories",
    (locale) => {
      const categories = new Intl.PluralRules(locale).resolvedOptions()
        .pluralCategories as string[]
      const wrong = leaves(MESSAGES[locale]).flatMap(([key, value]) =>
        pluralArms(value)
          .filter((arm) => !arm.startsWith("=") && !categories.includes(arm))
          .map((arm) => `${key}: ${arm}`),
      )
      expect(wrong).toEqual([])
    },
  )

  it.each(TRANSLATIONS)("%s leaves no French text untranslated", (locale) => {
    const untranslated = leaves(MESSAGES[locale])
      .filter(
        ([key, value]) =>
          value === FR.get(key) &&
          !wordless(value) &&
          !SAME_AS_FRENCH.has(value),
      )
      .map(([key, value]) => `${key}: ${value}`)
    expect(untranslated).toEqual([])
  })

  it.each(Object.keys(MESSAGES) as (keyof typeof MESSAGES)[])(
    "every journal sentence naming a card has {card} once (%s)",
    (locale) => {
      const missing = leaves(MESSAGES[locale])
        .filter(([key]) =>
          CARD_SENTENCES.some((prefix) => key.startsWith(`${prefix}.`)),
        )
        .filter(([, value]) => value.split("{card}").length !== 2)
        .map(([key]) => key)
      expect(missing).toEqual([])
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

describe("wording reviewed by a native reader", () => {
  const text = (messages: unknown) => leaves(messages).map(([, value]) => value)

  it("es: a problem is « avisado », not « denunciado »", () => {
    expect(es.site.prose.mail.report).toBe("Aviso")
    expect(
      text(es).filter((value) => /denunci\w* (un|el) problema/i.test(value)),
    ).toEqual([])
    expect(es.faq.categories.app.items[2]?.q).toBe(
      "¿Cómo aviso de un problema o de un apodo?",
    )
  })

  it("es: a page « ha dejado de existir », the Reserve has many cards", () => {
    expect(es.notFound.text).toBe(
      "Esta página no existe o ha dejado de existir.",
    )
    expect(text(es).filter((value) => /gruesa|adelgace/.test(value))).toEqual(
      [],
    )
  })

  it("it: no gendered « lui » for the player, about page « Informazioni su »", () => {
    expect(itMessages.game.counter.consequence.pair).not.toMatch(/\blui\b/)
    expect(itMessages.about.title).toBe("Informazioni su {site}")
  })
})
