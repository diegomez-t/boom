import { CODE_ALPHABET, CODE_LENGTH } from "@boom/protocol"
import { getTranslations } from "next-intl/server"
import { OgCode, OgLine, OgTitle, shareImage } from "@/components/og/images"
import { type Locale, OG_SIZE } from "@/lib/seo"
import { SITE_NAME } from "@/lib/site"

/** The preview of a game link: an invitation with the game's code. */
export const size = OG_SIZE
export const contentType = "image/png"

type Props = { params: Promise<{ locale: string; code: string }> }

export default async function Image({ params }: Props) {
  const { locale, code: raw } = await params
  // Only the characters a code can have: the address is anyone's to type.
  const code = [...raw.toUpperCase()]
    .filter((char) => CODE_ALPHABET.includes(char))
    .slice(0, CODE_LENGTH)
    .join("")
  const t = await getTranslations({ locale: locale as Locale })
  return shareImage(
    <OgTitle size={72}>{t("seo.game.invite", { site: SITE_NAME })}</OgTitle>,
    <OgLine kind="text">{t("home.code")}</OgLine>,
    <OgCode>{code}</OgCode>,
  )
}
