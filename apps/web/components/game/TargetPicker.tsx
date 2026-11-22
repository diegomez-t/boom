"use client"

import type { PlayerView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { Avatar } from "@/components/avatar/Avatar"
import { InkDialog } from "@/components/ink/InkDialog"
import styles from "./TargetPicker.module.css"

type Props = {
  players: PlayerView[]
  /** Never a target of one's own play. */
  viewerId: string
  onPick: (playerId: string) => void
  onCancel: () => void
}

/** Chooses the player a card is played on: the others still in play. */
export function TargetPicker({ players, viewerId, onPick, onCancel }: Props) {
  const t = useTranslations("game.pick")
  const targets = players.filter((p) => p.id !== viewerId && !p.eliminated)
  return (
    <InkDialog
      open
      onClose={onCancel}
      title={t("target")}
      closeLabel={t("cancel")}
    >
      <ul className={styles.players} data-choices>
        {targets.map((player) => (
          <li key={player.id}>
            <button
              type="button"
              className={styles.player}
              onClick={() => onPick(player.id)}
            >
              <Avatar
                id={player.avatar}
                name={player.name}
                size="md"
                isBot={player.isBot}
                decorative
              />
              <span className={styles.who}>
                <span className={styles.name} data-name>
                  {player.name}
                </span>
                <span className={styles.detail}>
                  {t("cards", { count: player.handCount })}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </InkDialog>
  )
}
