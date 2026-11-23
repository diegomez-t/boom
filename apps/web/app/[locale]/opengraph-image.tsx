import { getTranslations } from "next-intl/server"
import { OgLine, OgTitle, shareImage } from "@/components/og/images"
import { routing } from "@/i18n/routing"
import { OG_SIZE, toLocale } from "@/lib/seo"
import { SITE_NAME } from "@/lib/site"

/** The link preview of every page, in each language. */
export const size = OG_SIZE
export const contentType = "image/png"

type Props = { params: Promise<{ locale: string }> }

/** Drawn once per language at build time. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function Image({ params }: Props) {
  // An image route answers any address: an unknown language gets the default.
  const locale = toLocale((await params).locale)
  const t = await getTranslations({ locale })
  return shareImage(
    <OgTitle size={180}>{SITE_NAME}</OgTitle>,
    <OgLine kind="kicker">{t("seo.home.h1Sub")}</OgLine>,
    <OgLine kind="text">{t("home.tagline")}</OgLine>,
  )
}
