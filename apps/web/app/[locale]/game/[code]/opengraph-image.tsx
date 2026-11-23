import { CODE_ALPHABET, CODE_LENGTH } from "@boom/protocol"
import { getTranslations } from "next-intl/server"
import { OgCode, OgLine, OgTitle, shareImage } from "@/components/og/images"
import { OG_SIZE, toLocale } from "@/lib/seo"
import { SITE_NAME } from "@/lib/site"

/** The preview of a game link: an invitation with the game's code. */
export const size = OG_SIZE
export const contentType = "image/png"

/**
 * Drawn on demand (a code is anyone's to type): browsers, link-preview bots
 * and the proxy keep each image a day rather than having it drawn again.
 */
const CACHE_CONTROL = "public, max-age=86400, immutable"

type Props = { params: Promise<{ locale: string; code: string }> }

export default async function Image({ params }: Props) {
  const { locale, code: raw } = await params
  // Only the characters a code can have: the address is anyone's to type.
  const code = [...raw.toUpperCase()]
    .filter((char) => CODE_ALPHABET.includes(char))
    .slice(0, CODE_LENGTH)
    .join("")
  const t = await getTranslations({ locale: toLocale(locale) })
  const image = await shareImage(
    <OgTitle size={72}>{t("seo.game.invite", { site: SITE_NAME })}</OgTitle>,
    <OgLine kind="text">{t("home.code")}</OgLine>,
    <OgCode>{code}</OgCode>,
  )
  image.headers.set("Cache-Control", CACHE_CONTROL)
  return image
}
