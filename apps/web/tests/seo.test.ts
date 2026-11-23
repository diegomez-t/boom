import type { Metadata } from "next"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import robots from "../app/robots"
import sitemap from "../app/sitemap"
import { JsonLd } from "../components/site/JsonLd"
import { routing } from "../i18n/routing"
import {
  faqJsonLd,
  faqPageJsonLd,
  howToJsonLd,
  pageMetadata,
  rulesHowToJsonLd,
  siteJsonLd,
  toLocale,
} from "../lib/seo"
import { SITE_URL } from "../lib/site"
import fr from "../messages/fr.json"
import { config as proxyConfig } from "../proxy"

// The proxy's language routing needs Next's server runtime.
vi.mock("next-intl/middleware", () => ({ default: () => () => undefined }))

// The server-side translator, fed with the real messages.
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl")
  const messages = {
    fr: (await import("../messages/fr.json")).default,
    en: (await import("../messages/en.json")).default,
    es: (await import("../messages/es.json")).default,
    it: (await import("../messages/it.json")).default,
  }
  return {
    getTranslations: async ({
      locale,
      namespace,
    }: {
      locale: keyof typeof messages
      namespace?: string
    }) =>
      createTranslator({
        locale,
        messages: messages[locale],
        namespace: namespace as never,
      }),
    setRequestLocale: () => {},
  }
})

// Pages render links through the localized navigation, which needs Next.
vi.mock("@/i18n/navigation", () => ({
  Link: () => null,
  usePathname: () => "/",
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))

type PageModule = {
  generateMetadata: (props: {
    params: Promise<{ locale: string }>
  }) => Promise<Metadata>
}

/** Every public page, by path. */
const PAGES: Record<string, () => Promise<PageModule>> = {
  "/": () => import("../app/[locale]/page"),
  "/rules": () => import("../app/[locale]/rules/page"),
  "/faq": () => import("../app/[locale]/faq/page"),
  "/solo": () => import("../app/[locale]/solo/page"),
  "/lobby": () => import("../app/[locale]/lobby/page"),
  "/about": () => import("../app/[locale]/about/page"),
  "/legal": () => import("../app/[locale]/legal/page"),
  "/privacy": () => import("../app/[locale]/privacy/page"),
  "/terms": () => import("../app/[locale]/terms/page"),
}
const PUBLIC_PAGES = Object.keys(PAGES)

const localized = (path: string, locale: string) =>
  `/${locale}${path === "/" ? "" : path}`

type Image = { url: string; width?: number; height?: number; alt?: string }
const images = (metadata: Metadata) =>
  (metadata.openGraph?.images ?? []) as Image[]

describe("page metadata", () => {
  it("gives every language its canonical URL and hreflang links", async () => {
    for (const locale of routing.locales) {
      const metadata = await pageMetadata({
        locale,
        path: "/rules",
        title: "Règles de Boom",
      })
      expect(metadata.alternates?.canonical).toBe(`/${locale}/rules`)
      expect(metadata.alternates?.languages).toEqual({
        fr: "/fr/rules",
        en: "/en/rules",
        es: "/es/rules",
        it: "/it/rules",
        "x-default": "/rules",
      })
      expect(metadata.openGraph).toMatchObject({ url: `/${locale}/rules` })
      expect(metadata.robots).toBeUndefined()
    }
  })

  it("names the page once, then the site; the home page has the site title", async () => {
    const rules = await pageMetadata({
      locale: "fr",
      path: "/rules",
      title: "Règles de Boom",
    })
    expect(rules.title).toEqual({ absolute: "Règles de Boom" })
    const solo = await pageMetadata({
      locale: "fr",
      path: "/solo",
      title: "Jouer seul",
    })
    expect(solo.title).toEqual({ absolute: "Jouer seul — Boom" })
    const home = await pageMetadata({ locale: "fr", path: "/" })
    expect(home.title).toEqual({ absolute: fr.seo.title })
    expect(home.description).toBe(fr.seo.description)
    expect(home.alternates?.canonical).toBe("/fr")
  })

  it("previews links with the language's share image", async () => {
    const metadata = await pageMetadata({ locale: "es", path: "/faq" })
    expect(images(metadata)).toEqual([
      expect.objectContaining({
        url: "/es/opengraph-image",
        width: 1200,
        height: 630,
      }),
    ])
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" })
    expect(metadata.openGraph).toMatchObject({
      locale: "es_ES",
      alternateLocale: ["fr_FR", "en_US", "it_IT"],
    })
  })

  it.each(PUBLIC_PAGES)(
    "%s has its own metadata in every language",
    async (path) => {
      const page = await PAGES[path]?.()
      for (const locale of routing.locales) {
        const metadata = await (page as PageModule).generateMetadata({
          params: Promise.resolve({ locale }),
        })
        expect(metadata.alternates?.canonical).toBe(localized(path, locale))
        expect(
          String((metadata.title as { absolute: string }).absolute),
        ).toContain("Boom")
        expect(metadata.description).toBeTruthy()
      }
    },
  )
})

describe("game pages", () => {
  it("game pages are noindex with a link preview", async () => {
    const { generateMetadata } = await import(
      "../app/[locale]/game/[code]/layout"
    )
    const metadata: Metadata = await generateMetadata({
      params: Promise.resolve({ locale: "fr", code: "abc234" }),
    })
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(metadata.alternates?.canonical).toBeUndefined()
    expect(metadata.openGraph?.title).toBe(
      "Rejoins ma partie de Boom — code ABC234",
    )
    expect(images(metadata)[0]?.url).toBe("/fr/game/ABC234/opengraph-image")
  })
})

describe("sitemap", () => {
  const entries = sitemap()

  it("lists the public pages once per language", () => {
    expect(entries.map((entry) => entry.url).sort()).toEqual(
      PUBLIC_PAGES.flatMap((path) =>
        routing.locales.map(
          (locale) => `${SITE_URL}${localized(path, locale)}`,
        ),
      ).sort(),
    )
  })

  it("never lists a game", () => {
    expect(entries.some((entry) => entry.url.includes("/game"))).toBe(false)
  })

  it("points each page to its translations", () => {
    const rules = entries.find((entry) => entry.url === `${SITE_URL}/it/rules`)
    expect(rules?.alternates?.languages).toEqual({
      fr: `${SITE_URL}/fr/rules`,
      en: `${SITE_URL}/en/rules`,
      es: `${SITE_URL}/es/rules`,
      it: `${SITE_URL}/it/rules`,
      "x-default": `${SITE_URL}/rules`,
    })
  })
})

describe("robots.txt", () => {
  const { rules, sitemap: map } = robots()
  const list = Array.isArray(rules) ? rules : [rules]

  it("lets every crawler in, AI assistants included, and blocks nothing", () => {
    const agents = list.flatMap((rule) => [rule.userAgent ?? []].flat())
    for (const bot of ["*", "GPTBot", "ClaudeBot", "PerplexityBot"])
      expect(agents).toContain(bot)
    expect(agents).toContain("Google-Extended")
    for (const rule of list) {
      expect(rule.allow).toBe("/")
      expect(rule.disallow).toBeUndefined()
    }
  })

  it("points to the sitemap", () => {
    expect(map).toBe(`${SITE_URL}/sitemap.xml`)
  })
})

describe("structured data", () => {
  it("describes the game: 2 to 10 players, a card game, in 4 languages", async () => {
    const data = await siteJsonLd("fr")
    const game = data["@graph"].find((node) =>
      [node["@type"]].flat().includes("VideoGame"),
    ) as Record<string, unknown>
    expect(game.numberOfPlayers).toMatchObject({ minValue: 2, maxValue: 10 })
    expect(game.inLanguage).toEqual(["fr", "en", "es", "it"])
    expect(game.author).toMatchObject({ name: "Diego Gomez" })
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|"price"/)
  })

  it("publishes every FAQ question, and the home page's own", async () => {
    const all = Object.values(fr.faq.categories).flatMap(({ items }) => items)
    expect((await faqPageJsonLd("fr")).mainEntity).toHaveLength(all.length)
    expect((await faqJsonLd("fr")).mainEntity.map((q) => q.name)).toEqual(
      fr.seo.home.faq.map(({ q }) => q),
    )
  })

  it("gives the steps as plain text", async () => {
    const home = await howToJsonLd("fr")
    expect(home.step).toHaveLength(fr.seo.home.steps.length)
    const rules = await rulesHowToJsonLd("fr")
    expect(rules.step).toHaveLength(
      fr.rules.sections.setup.steps.length +
        fr.rules.sections.turn.steps.length,
    )
    const text = JSON.stringify(rules)
    expect(text).not.toMatch(/<\/?[a-zA-Z]+>/)
    expect(text).not.toMatch(/\{[a-zA-Z]+\}/)
  })
})

describe("proxy", () => {
  // Next matches the pattern against the whole path.
  const matcher = new RegExp(`^${proxyConfig.matcher[0]}$`)

  it("leaves the generated icons and the text files alone", () => {
    for (const path of [
      "/icon",
      "/apple-icon",
      "/robots.txt",
      "/sitemap.xml",
      "/llms.txt",
      "/llms-full.txt",
      "/indexnow.txt",
    ])
      expect(matcher.test(path)).toBe(false)
  })

  it("still routes the pages", () => {
    for (const path of ["/", "/rules", "/fr/faq", "/iconic"])
      expect(matcher.test(path)).toBe(true)
  })
})

describe("search snippets", () => {
  it("keeps the French title and description short enough to show whole", () => {
    expect(fr.seo.title.length).toBeLessThanOrEqual(60)
    expect(fr.seo.description.length).toBeLessThanOrEqual(160)
  })

  it("never lets a value close the JSON-LD script", () => {
    const html = renderToStaticMarkup(
      createElement(JsonLd, { data: { name: "</script><script>alert(1)" } }),
    )
    expect(html).toBe(
      '<script type="application/ld+json">{"name":"\\u003c/script>\\u003cscript>alert(1)"}</script>',
    )
  })
})

describe("share images", () => {
  it("reads the language from the address, the default one if unknown", () => {
    expect(toLocale("es")).toBe("es")
    expect(toLocale("xx")).toBe("fr")
  })

  it("draws a preview even for an unknown language", async () => {
    const { default: image } = await import("../app/[locale]/opengraph-image")
    const response = await image({ params: Promise.resolve({ locale: "xx" }) })
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/png")
    const { default: game } = await import(
      "../app/[locale]/game/[code]/opengraph-image"
    )
    const invite = await game({
      params: Promise.resolve({ locale: "xx", code: "abc234" }),
    })
    expect(invite.status).toBe(200)
  })
})
