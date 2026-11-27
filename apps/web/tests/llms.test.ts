import { describe, expect, it } from "vitest"
import { GET } from "../app/llms.txt/route"
import { llmsFull } from "../lib/llms"
import en from "../messages/en.json"
import es from "../messages/es.json"
import fr from "../messages/fr.json"
import itMessages from "../messages/it.json"

describe("llms-full.txt", () => {
  const text = llmsFull()

  it("has every language, with its rules and FAQ", () => {
    for (const messages of [fr, en, es, itMessages]) {
      const { rules, faq } = messages
      expect(text).toContain(faq.title)
      expect(text).toContain(faq.categories.strategy.items[0].q)
      expect(text).toContain(faq.categories.app.items[0].a)
      expect(text).toContain(rules.sections.end.heading)
      expect(text).toContain(rules.sections.tips.heading)
      expect(text).toContain(messages.seo.home.howTitle)
    }
  })

  it("keeps the numbered steps, the tables and every card", () => {
    expect(text).toContain(`1. ${fr.rules.sections.setup.steps[0]}`)
    expect(text).toContain("2. Piocher (obligatoire).")
    expect(text).toContain("| Joueurs | Cartes utilisées |")
    for (const name of ["Méga-Pétard", "Coupe-Mèche", "Camelotes"])
      expect(text).toContain(`##### ${name}`)
    expect(text).toContain(fr.rules.sections.cards.entries["fourre-tout"].count)
  })

  it("fills in the site's facts", () => {
    expect(text).toContain("Boom est un jeu de cartes d'élimination")
  })

  it("leaves no rich-text tag or unfilled value behind", () => {
    expect(text).not.toMatch(/<\/?[a-zA-Z]+>/)
    expect(text).not.toMatch(/\{[a-zA-Z]+\}/)
  })
})

describe("llms.txt", async () => {
  const text = await GET().text()

  it("states the players and the online rules right", () => {
    expect(text).toContain("for 2 to 10 players")
    expect(text).toContain("seats (2 to 10)")
    expect(text).toContain(
      "after each effect card or combination, a 5-second window opens",
    )
    expect(text).toContain("a Coupe-Mèche can never be cancelled")
    expect(text).toContain("never the Coupe-Mèche, form a Pair")
    expect(text).toContain("public games always have a timer")
  })

  it("points to the full reference", () => {
    expect(text).toContain("/llms-full.txt")
  })
})
