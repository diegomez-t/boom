"use client"

import type { GameView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { InkButton } from "@/components/ink/InkButton"
import { InkDialog } from "@/components/ink/InkDialog"
import styles from "./GameOverDialog.module.css"

type Props = {
  view: GameView
  /** The host starts the next game; the others wait. */
  canReplay: boolean
  onReplay: () => void
  onHome: () => void
}

/** Winner first, then the others from the last eliminated to the first. */
function ranking(view: GameView): string[] {
  const ids = [
    ...(view.winnerId ? [view.winnerId] : []),
    ...[...view.eliminationOrder].reverse(),
  ]
  // Anyone neither winner nor eliminated (no winner) closes the list.
  const rest = view.players.map((p) => p.id).filter((id) => !ids.includes(id))
  return [...new Set([...ids, ...rest])]
}

/** The end of the game: the winner, the ranking, and what comes next. */
export function GameOverDialog({ view, canReplay, onReplay, onHome }: Props) {
  const t = useTranslations("game.over")
  const name = (id: string) => view.players.find((p) => p.id === id)?.name ?? ""
  const me = view.viewerId
  const headline = !view.winnerId
    ? t("noWinner")
    : view.winnerId === me
      ? t("winner.me")
      : t("winner.other", { name: name(view.winnerId) })

  return (
    <InkDialog open onClose={() => {}} title={t("title")} dismissible={false}>
      <p className={styles.headline}>{headline}</p>
      <h3 className={styles.subtitle}>{t("ranking")}</h3>
      <ol className={styles.ranking} data-ranking>
        {ranking(view).map((id) => (
          <li
            key={id}
            className={styles.rank}
            data-winner={id === view.winnerId || undefined}
          >
            {id === me ? t("you", { name: name(id) }) : name(id)}
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        {canReplay ? (
          <InkButton variant="primary" onClick={onReplay}>
            {t("replay")}
          </InkButton>
        ) : (
          <p className={styles.waiting} aria-live="polite">
            {t("waitingHost")}
          </p>
        )}
        <InkButton onClick={onHome}>{t("home")}</InkButton>
      </div>
    </InkDialog>
  )
}
