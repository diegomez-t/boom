import type { CardView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { PlayingCard } from "@/components/cards/PlayingCard"
import styles from "./PeekStrip.module.css"

/**
 * The top of the Réserve seen with Longue-Vue or Main Habile, top card
 * first. Only the viewer's GameView carries it, so only they see it.
 */
export function PeekStrip({ cards }: { cards: CardView[] }) {
  const t = useTranslations("game.peek")
  if (cards.length === 0) return null
  return (
    <section className={styles.peek} aria-label={t("title")} data-peek>
      <div className={styles.text}>
        <h2 className={styles.title}>{t("title")}</h2>
        <p className={styles.hint}>{t("hint")}</p>
      </div>
      <ol className={styles.cards}>
        {cards.map((card) => (
          <li key={card.id}>
            <PlayingCard card={card} size="sm" />
          </li>
        ))}
      </ol>
    </section>
  )
}
