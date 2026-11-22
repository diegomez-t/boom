import type { Metadata, Viewport } from "next"
import { IM_Fell_English, IM_Fell_English_SC } from "next/font/google"
import { notFound } from "next/navigation"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ServiceWorker } from "@/components/pwa/ServiceWorker"
import { JsonLd } from "@/components/site/JsonLd"
import { ThemeScript } from "@/components/theme/ThemeScript"
import { ThemeSync } from "@/components/theme/ThemeSync"
import { routing } from "@/i18n/routing"
import { type Locale, pageMetadata, siteJsonLd } from "@/lib/seo"
import { EDITOR, EDITOR_LINKS, SITE_NAME, SITE_URL } from "@/lib/site"
import "../styles/tokens.css"
import "../styles/base.css"

const title = IM_Fell_English_SC({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-title",
})
const text = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-text",
})

/** The 4 languages are the only first segments: anything else is a 404. */
export const dynamicParams = false

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

/**
 * Defaults for every page; each page sets its own title, canonical URL and
 * preview. The icons come from `app/icon.tsx` and `app/apple-icon.tsx`.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale as Locale
  if (!hasLocale(routing.locales, locale)) notFound()
  const t = await getTranslations({ locale, namespace: "seo" })
  return {
    ...(await pageMetadata({ locale, path: "/" })),
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    keywords: t("keywords")
      .split(",")
      .map((keyword) => keyword.trim()),
    authors: [{ name: EDITOR, url: EDITOR_LINKS.website.href }],
    creator: EDITOR,
    publisher: EDITOR,
    category: "games",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    // Search Console and Bing Webmaster Tools ownership, set at build time.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : undefined,
    },
    formatDetection: { telephone: false, email: false, address: false },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf6" },
    { media: "(prefers-color-scheme: dark)", color: "#16181d" },
  ],
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)

  return (
    <html
      lang={locale}
      className={`${title.variable} ${text.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <JsonLd data={await siteJsonLd(locale)} />
        <NextIntlClientProvider>
          <ThemeSync />
          <ServiceWorker />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
