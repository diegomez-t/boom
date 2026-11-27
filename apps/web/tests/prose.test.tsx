import type { CardKind } from "@boom/engine"
import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { type ProseNamespace, ProsePage } from "../components/site/Prose"
import { RULE_CARDS, RuleCards } from "../components/site/RuleCards"
import fr from "../messages/fr.json"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as ReactNode}
    </a>
  ),
  usePathname: () => "/",
  useRouter: () => ({ replace: () => {}, push: () => {} }),
}))

const render = (node: ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={fr}
      timeZone="UTC"
      onError={(error) => {
        throw error
      }}
    >
      {node}
    </NextIntlClientProvider>,
  )

const page = (namespace: ProseNamespace) =>
  namespace === "rules"
    ? render(
        <ProsePage
          namespace="rules"
          updated={false}
          slots={{ cards: <RuleCards /> }}
        />,
      )
    : render(
        <ProsePage namespace={namespace} updated={namespace !== "about"} />,
      )

/** The visible text: tags dropped, entities decoded. */
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")

const TITLES: Record<ProseNamespace, string> = {
  rules: "Règles de Boom",
  about: "À propos de Boom",
  legal: "Mentions légales",
  privacy: "Politique de confidentialité",
  terms: "Conditions d'utilisation",
}

const NAMESPACES = Object.keys(TITLES) as ProseNamespace[]

describe.each(NAMESPACES)("%s page", (namespace) => {
  const html = page(namespace)

  it("renders its title and sections inside the shell's only main", () => {
    expect(html.match(/<main/g)).toHaveLength(1)
    expect(text(html.match(/<h1[^>]*>.*?<\/h1>/)?.[0] ?? "")).toBe(
      TITLES[namespace],
    )
    expect(html.match(/<section/g)?.length).toBeGreaterThanOrEqual(1)
    expect(html).toMatch(/<section[^>]*><h2/)
  })

  it("leaves no message tag or placeholder unrendered", () => {
    expect(html).not.toContain("&lt;")
    expect(html).not.toMatch(/<(b|rules|privacy|legal|contact\w*)>/)
    expect(text(html)).not.toMatch(/\{\w+\}/)
  })
})

describe("legal pages", () => {
  it.each(["legal", "privacy", "terms"] as const)(
    "%s shows the update date",
    (namespace) => {
      expect(page(namespace)).toContain("Mis à jour le 23 novembre 2026")
    },
  )

  it.each(["rules", "about"] as const)("%s has no update date", (namespace) => {
    expect(page(namespace)).not.toContain("Mis à jour le")
  })

  it("names the host with its address and phone, and the minimum age", () => {
    expect(page("legal")).toContain("Scaleway SAS")
    expect(text(page("legal"))).toContain(fr.site.host.location)
    expect(text(page("legal"))).toContain("+33 1 84 13 00 00")
    expect(page("terms")).toContain("moins de 15 ans")
    expect(page("privacy")).toContain("moins de 15 ans")
  })
})

describe("privacy page", () => {
  const html = page("privacy")

  it.each([
    "boom:profile",
    "boom:token",
    "boom:solo",
    "boom:theme",
    "boom:installDismissed",
  ])("lists the %s storage key", (key) => {
    expect(html).toContain(key)
  })

  it("says games live in server memory and nothing tracks", () => {
    expect(text(html)).toContain("en mémoire seulement")
    expect(text(html)).toContain("pas de cookie de suivi")
    expect(text(html)).toContain("CNIL")
  })

  it("covers emails sent to the contact address, which stay optional", () => {
    expect(text(html)).not.toContain("pas d'e-mail")
    expect(text(html)).toContain(
      "écrire à l'adresse de contact reste facultatif",
    )
    const row = fr.privacy.sections.data.table.rows.find(([data]) =>
      data.includes("si tu écris à l'adresse de contact"),
    )
    expect(row?.[1]).toContain("Te répondre")
    expect(row?.[2]).toContain("fournisseur de messagerie")
    expect(row?.[2]).toContain("un an au plus")
  })
})

describe("contact address", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it.each(["legal", "privacy", "terms", "about"] as const)(
    "%s says it is coming while it is not set, never a broken mailto",
    (namespace) => {
      const html = page(namespace)
      expect(html).toContain("adresse de contact bientôt disponible")
      expect(html).not.toContain("mailto:")
    },
  )

  it.each(["legal", "privacy", "terms", "about"] as const)(
    "%s links the address once it is set",
    async (namespace) => {
      vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@example.org")
      vi.resetModules()
      const { ProsePage: Fresh } = await import("../components/site/Prose")
      const html = render(<Fresh namespace={namespace} />)
      expect(html).toContain('href="mailto:contact@example.org?subject=Boom')
      expect(html).toContain(">contact@example.org</a>")
      expect(html).not.toContain("adresse de contact bientôt disponible")
    },
  )
})

describe("about page", () => {
  const html = page("about")

  it("credits the rules' author and links the editor", () => {
    expect(text(html)).toContain("Diego Gomez")
    expect(html).toContain('href="https://www.gomezdiego.dev/fr"')
    expect(html).toContain('href="https://github.com/diegomez-t"')
    expect(html).toContain('href="https://www.linkedin.com/in/gomez-diego-dev"')
  })

  it("credits avatars, icons and fonts with their licences", () => {
    expect(text(html)).toContain("Notionists")
    expect(html).toContain(
      'href="https://www.dicebear.com" target="_blank" rel="noopener">DiceBear</a>',
    )
    expect(html).toContain(
      `href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">${fr.about.credits.avatarsLicence}</a>`,
    )
    expect(html).toContain('href="https://github.com/PapillonApp/papicons"')
    expect(html).toContain(
      'href="https://fonts.google.com/specimen/IM+Fell+English"',
    )
    expect(html).toContain('href="https://openfontlicense.org"')
  })
})

describe("rules page", () => {
  const html = page("rules")
  const { back: _, ...CARD_NAMES } = fr.cards
  const KINDS = Object.keys(CARD_NAMES) as CardKind[]

  it("covers the 17 kinds of cards, each with its drawing", () => {
    expect(KINDS).toHaveLength(17)
    expect(RULE_CARDS.flatMap((entry) => entry.kinds).sort()).toEqual(
      [...KINDS].sort(),
    )
    for (const kind of KINDS) {
      expect(text(html)).toContain(CARD_NAMES[kind].name)
    }
    expect(html.match(/<svg/g)).toHaveLength(17)
  })

  it("has a text for every card entry and nothing more", () => {
    expect(Object.keys(fr.rules.sections.cards.entries)).toEqual(
      RULE_CARDS.map((entry) => entry.id),
    )
  })

  it("states the online adaptations and Diego's clarifications", () => {
    const body = text(html)
    expect(body).toContain("5 secondes")
    expect(body).toContain("15 secondes")
    expect(body).toContain("ne peut jamais entrer dans une Paire ou un Brelan")
    expect(body).toContain("ses tours restants sont perdus")
    expect(body).toContain("en secret")
    expect(body).toContain("tu n'es pas éliminé")
  })
})
