import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { FaqPage } from "@/components/site/FaqPage"
import { JsonLd } from "@/components/site/JsonLd"
import { routing } from "@/i18n/routing"
import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  type Locale,
  pageMetadata,
} from "@/lib/seo"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale })
  return pageMetadata({
    locale,
    path: "/faq",
    title: t("faq.title"),
    description: t("seo.pages.faq"),
  })
}

export default async function FaqRoute({ params }: Props) {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: "faq" })
  return (
    <>
      <JsonLd data={await breadcrumbJsonLd(locale, "/faq", t("title"))} />
      <JsonLd data={await faqPageJsonLd(locale)} />
      <FaqPage />
    </>
  )
}
