import { CARD_FAMILY, type CardKind } from "@boom/engine"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { CardBack } from "@/components/cards/CardBack"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { ThemeSwitch } from "@/components/settings/ThemeSwitch"
import { cardEffectKey, cardNameKey } from "@/lib/cards"
import styles from "./page.module.css"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = { robots: { index: false, follow: false } }

const KINDS = Object.keys(CARD_FAMILY) as CardKind[]

/** Provisional, unlinked review sheet of every card (removed in plan 4). */
export default async function CardsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  return (
    <main className={styles.page}>
      <ThemeSwitch />
      <div className={styles.grid}>
        {KINDS.map((kind, index) => (
          <figure key={kind} className={styles.figure}>
            <PlayingCard
              card={{ id: kind, kind, spark: index % 2 === 1 }}
              size="lg"
            />
            <figcaption className={styles.caption}>
              <b>{t(cardNameKey(kind))}</b> {t(cardEffectKey(kind))}
            </figcaption>
          </figure>
        ))}
        <figure className={styles.figure}>
          <CardBack size="lg" count={31} />
          <figcaption className={styles.caption}>{t("cards.back")}</figcaption>
        </figure>
      </div>
      <div className={styles.row}>
        <PlayingCard
          card={{ id: "s", kind: "patate-chaude", spark: true }}
          size="sm"
        />
        <PlayingCard
          card={{ id: "m", kind: "coupe-meche", spark: false }}
          size="md"
        />
        <PlayingCard
          card={{ id: "x", kind: "tribut", spark: false }}
          size="md"
          selected
        />
        <CardBack size="sm" />
        <CardBack size="md" count={4} />
      </div>
    </main>
  )
}
