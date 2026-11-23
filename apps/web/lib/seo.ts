import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { routing } from "@/i18n/routing"
import { plainText } from "./plainText"
import { EDITOR, EDITOR_LINKS, SITE_NAME, SITE_URL } from "./site"

export type Locale = (typeof routing.locales)[number]

/** A locale from an address, or the default one when it is not a locale. */
export const toLocale = (value: string): Locale =>
  routing.locales.find((locale) => locale === value) ?? routing.defaultLocale

/** Size of the link previews drawn by the `opengraph-image` routes. */
export const OG_SIZE = { width: 1200, height: 630 }

/** Open Graph locale of each language. */
export const OG_LOCALES: Record<Locale, string> = {
  fr: "fr_FR",
  en: "en_US",
  es: "es_ES",
  it: "it_IT",
}

/** A page in one language: `/es/rules`, `/fr` for the home page. */
export const localizedPath = (path: string, locale: Locale) =>
  `/${locale}${path === "/" ? "" : path}`

export const absoluteUrl = (path: string) => `${SITE_URL}${path}`

/** hreflang links: every translation, and the language-detecting root. */
export const languageAlternates = (path: string) => ({
  ...Object.fromEntries(
    routing.locales.map((locale) => [locale, localizedPath(path, locale)]),
  ),
  "x-default": path,
})

/**
 * Title, description, canonical URL, translations and link preview of a page.
 * `title` is the page's own name (the site name is appended unless it is
 * already there), omitted for the home page. `index: false` keeps the page
 * out of search results but keeps its preview, for game links shared in
 * chats. `image` is the path of the preview (under the language) and its
 * alternative text; the language's share image by default.
 */
export async function pageMetadata({
  locale,
  path,
  title,
  description,
  index = true,
  image,
}: {
  locale: Locale
  path: string
  title?: string
  description?: string
  index?: boolean
  image?: { path: string; alt: string }
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "seo" })
  const fullTitle = !title
    ? t("title")
    : title.includes(SITE_NAME)
      ? title
      : `${title} — ${SITE_NAME}`
  const text = description ?? t("description")
  const url = localizedPath(path, locale)
  const preview = {
    url: localizedPath(image?.path ?? "/opengraph-image", locale),
    ...OG_SIZE,
    type: "image/png",
    alt: image?.alt ?? t("ogAlt"),
  }
  return {
    title: { absolute: fullTitle },
    description: text,
    alternates: index
      ? {
          canonical: url,
          languages: languageAlternates(path),
          // Points AI assistants to the plain-text summary of the site.
          types: { "text/plain": "/llms.txt" },
        }
      : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description: text,
      url,
      locale: OG_LOCALES[locale],
      alternateLocale: routing.locales
        .filter((other) => other !== locale)
        .map((other) => OG_LOCALES[other]),
      images: [preview],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: text,
      images: [preview],
    },
    ...(index ? {} : { robots: { index: false, follow: false } }),
  }
}

const author = {
  "@type": "Person",
  name: EDITOR,
  url: EDITOR_LINKS.website.href,
  sameAs: Object.values(EDITOR_LINKS).map((link) => link.href),
}

/** schema.org description of the site and the game, on every page. */
export async function siteJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "seo" })
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        description: t("description"),
        inLanguage: locale,
        publisher: author,
      },
      {
        "@type": ["VideoGame", "WebApplication"],
        "@id": `${SITE_URL}/#game`,
        name: SITE_NAME,
        url: absoluteUrl(localizedPath("/", locale)),
        description: t("description"),
        image: absoluteUrl(localizedPath("/opengraph-image", locale)),
        inLanguage: [...routing.locales],
        genre: ["Card game", "Party game"],
        keywords: t("keywords"),
        applicationCategory: "GameApplication",
        applicationSubCategory: "Card game",
        operatingSystem: "Any (web browser)",
        browserRequirements: "Requires JavaScript",
        gamePlatform: ["Web browser", "Desktop", "Mobile", "Tablet"],
        playMode: ["MultiPlayer", "SinglePlayer"],
        numberOfPlayers: {
          "@type": "QuantitativeValue",
          minValue: 2,
          maxValue: 10,
        },
        isAccessibleForFree: true,
        author,
        publisher: author,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
    ],
  }
}

type Faq = { q: string; a: string }

const questions = (items: Faq[], locale: Locale) =>
  items.map(({ q, a }) => ({
    "@type": "Question",
    name: plainText(q, locale),
    acceptedAnswer: { "@type": "Answer", text: plainText(a, locale) },
  }))

/** schema.org FAQ of the home page, matching the questions shown on it. */
export async function faqJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "seo.home" })
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: questions(t.raw("faq") as Faq[], locale),
  }
}

/** schema.org FAQ of the /faq page: every question of every theme. */
export async function faqPageJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "faq" })
  const categories = t.raw("categories") as Record<string, { items: Faq[] }>
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: questions(
      Object.values(categories).flatMap(({ items }) => items),
      locale,
    ),
  }
}

/** Steps to follow, each linking to the section of the page that has it. */
type Step = { text: string; anchor: string }

const howTo = (locale: Locale, name: string, path: string, steps: Step[]) => ({
  "@context": "https://schema.org",
  "@type": "HowTo",
  name,
  inLanguage: locale,
  step: steps.map(({ text: message, anchor }, i) => {
    const text = plainText(message, locale)
    return {
      "@type": "HowToStep",
      position: i + 1,
      name: text,
      text,
      url: absoluteUrl(`${localizedPath(path, locale)}#${anchor}`),
    }
  }),
})

const inSection = (anchor: string, texts: string[]): Step[] =>
  texts.map((text) => ({ text, anchor }))

/** schema.org HowTo of the home page: the steps shown under "How to play". */
export async function howToJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "seo.home" })
  return howTo(
    locale,
    t("howTitle"),
    "/",
    inSection("how", t.raw("steps") as string[]),
  )
}

/** schema.org HowTo of the rules page: the setup, then a turn. */
export async function rulesHowToJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "rules" })
  return {
    ...howTo(locale, plainText(t.raw("title") as string, locale), "/rules", [
      ...inSection("setup", t.raw("sections.setup.steps") as string[]),
      ...inSection("turn", t.raw("sections.turn.steps") as string[]),
    ]),
    description: plainText(t.raw("intro") as string, locale),
  }
}

/** schema.org breadcrumb of a page under the home page. */
export async function breadcrumbJsonLd(
  locale: Locale,
  path: string,
  name: string,
) {
  const t = await getTranslations({ locale, namespace: "seo" })
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: t("breadcrumbHome"),
        item: absoluteUrl(localizedPath("/", locale)),
      },
      {
        "@type": "ListItem",
        position: 2,
        name,
        item: absoluteUrl(localizedPath(path, locale)),
      },
    ],
  }
}
