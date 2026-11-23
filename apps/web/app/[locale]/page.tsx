import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasLocale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { Home } from "@/components/home/Home"
import { HomeAbout } from "@/components/home/HomeAbout"
import { JsonLd } from "@/components/site/JsonLd"
import { routing } from "@/i18n/routing"
import { faqJsonLd, howToJsonLd, type Locale, pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  return pageMetadata({ locale, path: "/" })
}

export default async function HomePage({ params }: Props) {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  return (
    <>
      <JsonLd data={await faqJsonLd(locale)} />
      <JsonLd data={await howToJsonLd(locale)} />
      <Home>
        <HomeAbout />
      </Home>
    </>
  )
}
