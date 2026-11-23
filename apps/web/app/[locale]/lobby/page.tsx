import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { PublicGames } from "@/components/lobby/PublicGames"
import { routing } from "@/i18n/routing"
import { type Locale, pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "seo" })
  return pageMetadata({
    locale,
    path: "/lobby",
    title: t("titles.lobby"),
    description: t("pages.lobby"),
  })
}

export default async function LobbyPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return <PublicGames />
}
