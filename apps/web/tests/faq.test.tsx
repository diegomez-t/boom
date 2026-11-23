import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { FaqPage } from "../components/site/FaqPage"
import fr from "../messages/fr.json"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as ReactNode}
    </a>
  ),
  usePathname: () => "/faq",
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}))

const html = renderToStaticMarkup(
  <NextIntlClientProvider
    locale="fr"
    messages={fr}
    timeZone="UTC"
    onError={(error) => {
      throw error
    }}
  >
    <FaqPage />
  </NextIntlClientProvider>,
)

const text = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")

const questions = Object.values(fr.faq.categories).flatMap((c) => c.items)

describe("FAQ page", () => {
  it("renders its title inside the shell's only main", () => {
    expect(html.match(/<main/g)).toHaveLength(1)
    expect(text(html.match(/<h1[^>]*>.*?<\/h1>/)?.[0] ?? "")).toBe(fr.faq.title)
  })

  it("has a section per category: playing, rules, strategy, app", () => {
    expect(Object.keys(fr.faq.categories)).toEqual([
      "play",
      "rules",
      "strategy",
      "app",
    ])
    expect(html.match(/<section/g)).toHaveLength(4)
  })

  it("asks 15 to 20 questions, each in a details element", () => {
    expect(questions.length).toBeGreaterThanOrEqual(15)
    expect(questions.length).toBeLessThanOrEqual(20)
    expect(html.match(/<details/g)).toHaveLength(questions.length)
    for (const { q } of questions) expect(text(html)).toContain(q)
  })

  it.each([
    "Combien de joueurs",
    "Peut-on jouer seul",
    "Que se passe-t-il si je quitte",
    "Comment marche le Contrordre en ligne",
    "Mes parties sont-elles enregistrées",
  ])("answers « %s ? »", (question) => {
    expect(questions.some(({ q }) => q.startsWith(question))).toBe(true)
  })

  it("leaves no message tag or placeholder unrendered", () => {
    expect(html).not.toContain("&lt;")
    expect(text(html)).not.toMatch(/\{\w+\}/)
  })
})
