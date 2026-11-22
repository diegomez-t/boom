import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLd } from "@/components/site/JsonLd"
import { ProsePage } from "@/components/site/Prose"
import { routing } from "@/i18n/routing"
import { breadcrumbJsonLd, type Locale, pageMetadata } from "@/lib/seo"
import { SITE_NAME } from "@/lib/site"

type Props = { params: Promise<{ locale: string }> }

const title = async (locale: Locale) =>
  (await getTranslations({ locale, namespace: "privacy" }))("title", {
    site: SITE_NAME,
  })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "seo.pages" })
  return pageMetadata({
    locale,
    path: "/privacy",
    title: await title(locale),
    description: t("privacy"),
  })
}

export default async function PrivacyPage({ params }: Props) {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return (
    <>
      <JsonLd
        data={await breadcrumbJsonLd(locale, "/privacy", await title(locale))}
      />
      <ProsePage namespace="privacy" />
    </>
  )
}
