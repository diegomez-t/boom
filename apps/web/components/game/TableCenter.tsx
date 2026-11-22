import type { GameView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { CardBack } from "@/components/cards/CardBack"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { Journal } from "./Journal"
import styles from "./TableCenter.module.css"

/** The Réserve face down, the top of the Tas de cendres, and the journal. */
export function TableCenter({ view }: { view: GameView }) {
  const t = useTranslations("game.table")
  return (
    <section className={styles.table} aria-label={t("label")}>
      <figure className={styles.pile}>
        <CardBack count={view.reserveCount} />
        <figcaption className={styles.caption}>{t("reserve")}</figcaption>
      </figure>
      <figure className={styles.pile}>
        {view.ashesTop ? (
          <PlayingCard card={view.ashesTop} />
        ) : (
          <span
            className={styles.empty}
            role="img"
            aria-label={t("ashesEmpty")}
          />
        )}
        <figcaption className={styles.caption}>
          <span className={styles.long}>{t("ashes")}</span>
          <span className={styles.short}>{t("ashesShort")}</span>
        </figcaption>
      </figure>
      <Journal view={view} />
    </section>
  )
}
