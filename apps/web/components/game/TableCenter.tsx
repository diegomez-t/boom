import type { GameView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { CardBack } from "@/components/cards/CardBack"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { Journal } from "./Journal"
import styles from "./TableCenter.module.css"

type Props = {
  view: GameView
  /** When I may draw now: a tap on the Réserve draws. */
  onDraw?: () => void
  /** The journal shows on demand; hidden, screen readers still hear it. */
  showJournal?: boolean
}

/** The Réserve face down, the top of the Tas de cendres, and the journal. */
export function TableCenter({ view, onDraw, showJournal = false }: Props) {
  const t = useTranslations("game.table")
  return (
    <section className={styles.table} aria-label={t("label")}>
      <div className={styles.piles}>
        <figure className={styles.pile}>
          <div className={styles.spot} data-anchor="reserve">
            {onDraw ? (
              <button
                type="button"
                className={styles.draw}
                aria-label={t("draw")}
                onClick={onDraw}
              >
                <CardBack
                  count={view.reserveCount}
                  hideCount={!view.settings.showReserveCount}
                />
              </button>
            ) : (
              <CardBack
                count={view.reserveCount}
                hideCount={!view.settings.showReserveCount}
              />
            )}
          </div>
          <figcaption className={styles.caption}>{t("reserve")}</figcaption>
        </figure>
        <figure className={styles.pile}>
          <div className={styles.spot} data-anchor="ashes">
            {view.ashesTop ? (
              <PlayingCard card={view.ashesTop} />
            ) : (
              <span
                className={styles.empty}
                role="img"
                aria-label={t("ashesEmpty")}
              />
            )}
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.long}>{t("ashes")}</span>
            <span className={styles.short}>{t("ashesShort")}</span>
          </figcaption>
        </figure>
      </div>
      <div className={showJournal ? styles.journal : "visually-hidden"}>
        <Journal view={view} />
      </div>
    </section>
  )
}
