import type { CardView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { PlayingCard } from "@/components/cards/PlayingCard"
import styles from "./Hand.module.css"

type Props = {
  cards: CardView[]
  selected: ReadonlySet<string>
  onToggle: (cardId: string) => void
}

/** The viewer's cards in a fan; a tap raises (selects) or lowers a card. */
export function Hand({ cards, selected, onToggle }: Props) {
  const t = useTranslations("game.hand")
  return (
    <section className={styles.hand} aria-label={t("label")}>
      <p className={styles.count}>{t("count", { count: cards.length })}</p>
      <ul className={styles.fan} data-hand>
        {cards.map((card) => (
          <li key={card.id} className={styles.slot}>
            <PlayingCard
              card={card}
              selected={selected.has(card.id)}
              onClick={() => onToggle(card.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
