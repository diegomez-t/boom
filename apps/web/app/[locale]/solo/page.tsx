import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { SoloSetup } from "@/components/solo/SoloSetup"
import { routing } from "@/i18n/routing"
import { type Locale, pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "seo" })
  return pageMetadata({
    locale,
    path: "/solo",
    title: t("titles.solo"),
    description: t("pages.solo"),
  })
}

export default async function SoloPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return <SoloSetup />
}
