import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import { routing } from "@/i18n/routing"
import { type Locale, pageMetadata } from "@/lib/seo"
import { SITE_NAME } from "@/lib/site"

type Props = { params: Promise<{ locale: string; code: string }> }

/** A game link is kept out of search results but previews as an invitation. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, code: raw } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  const code = raw.toUpperCase()
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "seo.game",
  })
  return pageMetadata({
    locale: locale as Locale,
    path: `/game/${code}`,
    title: t("title", { site: SITE_NAME, code }),
    description: t("description"),
    index: false,
    image: { path: `/game/${code}/opengraph-image`, alt: t("alt") },
  })
}

export default function GameLayout({ children }: { children: ReactNode }) {
  return children
}
