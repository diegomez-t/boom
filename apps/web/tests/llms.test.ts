import { describe, expect, it } from "vitest"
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
    expect(text).toContain("| Joueurs | Série utilisée |")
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
