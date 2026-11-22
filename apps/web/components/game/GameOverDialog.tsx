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
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  onReplay: () => void
  onHome: () => void
  /** A refusal of my last action, shown in the dialog. */
  error?: string | null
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
export function GameOverDialog({
  view,
  canReplay,
  busy = false,
  error = null,
  onReplay,
  onHome,
}: Props) {
  const t = useTranslations()
  const name = (id: string) =>
    view.players.find((p) => p.id === id)?.name ?? t("game.log.someone")
  const me = view.viewerId
  const headline = !view.winnerId
    ? t("game.over.noWinner")
    : view.winnerId === me
      ? t("game.over.winner.me")
      : t("game.over.winner.other", { name: name(view.winnerId) })

  return (
    <InkDialog
      open
      onClose={() => {}}
      title={t("game.over.title")}
      dismissible={false}
      error={error}
    >
      <p className={styles.headline}>{headline}</p>
      <h3 className={styles.subtitle}>{t("game.over.ranking")}</h3>
      <ol className={styles.ranking} data-ranking>
        {ranking(view).map((id) => (
          <li
            key={id}
            className={styles.rank}
            data-winner={id === view.winnerId || undefined}
          >
            {id === me ? t("game.over.you", { name: name(id) }) : name(id)}
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        {canReplay ? (
          <InkButton variant="primary" disabled={busy} onClick={onReplay}>
            {t("game.over.replay")}
          </InkButton>
        ) : (
          <p className={styles.waiting} aria-live="polite">
            {t("game.over.waitingHost")}
          </p>
        )}
        <InkButton onClick={onHome}>{t("game.over.home")}</InkButton>
      </div>
    </InkDialog>
  )
}
