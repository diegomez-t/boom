"use client"

import { type CardView, TRIBUTE_MS } from "@boom/engine"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { InkButton } from "@/components/ink/InkButton"
import { InkDialog } from "@/components/ink/InkDialog"
import { Countdown } from "./Countdown"
import styles from "./TributePicker.module.css"

type Props = {
  /** My hand. */
  hand: CardView[]
  /** Name of the player who played the Tribut. */
  to: string
  endsAt: number
  offset: number
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  onGive: (cardId: string) => void
  /** A refusal of my last action, shown in the dialog. */
  error?: string | null
}

/** I owe a Tribut: I pick the card to give before the time runs out. */
export function TributePicker({
  hand,
  to,
  endsAt,
  offset,
  busy = false,
  error = null,
  onGive,
}: Props) {
  const t = useTranslations("game.tribute")
  const [chosen, setChosen] = useState<string | null>(null)
  // A card that left the hand meanwhile cannot be given.
  const card = hand.find((c) => c.id === chosen)
  return (
    <InkDialog
      open
      onClose={() => {}}
      title={t("title")}
      dismissible={false}
      error={error}
    >
      <div className={styles.head}>
        <p className={styles.prompt}>{t("prompt", { name: to })}</p>
        <span className={styles.ring}>
          <Countdown endsAt={endsAt} offset={offset} totalMs={TRIBUTE_MS} />
        </span>
      </div>
      <ul className={styles.cards} data-choices>
        {hand.map((c) => (
          <li key={c.id}>
            <PlayingCard
              card={c}
              selected={c.id === card?.id}
              onClick={() => setChosen(c.id)}
            />
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <InkButton
          variant="primary"
          disabled={!card || busy}
          onClick={() => card && onGive(card.id)}
        >
          {t("give")}
        </InkButton>
      </div>
    </InkDialog>
  )
}
