import type { CardView } from "@boom/engine"
import { useTranslations } from "next-intl"
import type { Ref } from "react"
import { PlayingCard } from "@/components/cards/PlayingCard"
import styles from "./Hand.module.css"

type Props = {
  ref?: Ref<HTMLUListElement>
  /** Whose hand: cards fly to and from `player:<id>`. */
  playerId: string
  cards: CardView[]
  selected: ReadonlySet<string>
  onToggle: (cardId: string) => void
}

/** The viewer's cards in a fan; a tap raises (selects) or lowers a card. */
export function Hand({ ref, playerId, cards, selected, onToggle }: Props) {
  const t = useTranslations("game.hand")
  return (
    <section className={styles.hand} aria-label={t("label")}>
      <p className={styles.count}>{t("count", { count: cards.length })}</p>
      <ul
        ref={ref}
        className={styles.fan}
        data-hand
        data-anchor={`player:${playerId}`}
      >
        {cards.map((card) => (
          <li key={card.id} className={styles.slot} data-card={card.id}>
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
