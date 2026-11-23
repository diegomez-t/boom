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
  (await getTranslations({ locale, namespace: "terms" }))("title", {
    site: SITE_NAME,
  })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "seo.pages" })
  return pageMetadata({
    locale,
    path: "/terms",
    title: await title(locale),
    description: t("terms"),
  })
}

export default async function TermsPage({ params }: Props) {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return (
    <>
      <JsonLd
        data={await breadcrumbJsonLd(locale, "/terms", await title(locale))}
      />
      <ProsePage namespace="terms" />
    </>
  )
}
