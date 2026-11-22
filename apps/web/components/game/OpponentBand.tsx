import type { PlayerView } from "@boom/engine"
import { useTranslations } from "next-intl"
import styles from "./OpponentBand.module.css"
import { OpponentChip } from "./OpponentChip"

type Props = {
  /** The other players, in play order after the viewer. */
  players: PlayerView[]
  currentPlayerId: string | null
  turnsOwed: number
  hostId: string
  /** Who exploded before our eyes, with the journal entry that said so. */
  explosions?: Record<string, number>
}

/** One chip per opponent in a band that scrolls sideways when too wide. */
export function OpponentBand({
  players,
  currentPlayerId,
  turnsOwed,
  hostId,
  explosions = {},
}: Props) {
  const t = useTranslations("game.opponents")
  return (
    <section className={styles.band} aria-label={t("label")} data-opponents>
      <ul className={styles.list}>
        {players.map((player) => {
          const active = player.id === currentPlayerId
          return (
            <li key={player.id} className={styles.item}>
              <OpponentChip
                player={player}
                active={active}
                owed={active ? turnsOwed : 0}
                isHost={player.id === hostId}
                burst={explosions[player.id]}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
