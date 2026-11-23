import type { PlayerView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { Avatar } from "@/components/avatar/Avatar"
import { Explosion } from "./Explosion"
import styles from "./OpponentChip.module.css"

/** Backs drawn under the name at most; the text says the exact count. */
const MAX_BACKS = 12

type Props = {
  player: PlayerView
  /** It is this player's turn. */
  active: boolean
  /** Turns this player must play (an orange label from 2). */
  owed: number
  isHost: boolean
  /** The journal entry of this player's explosion, seen happening. */
  burst?: number
}

/** An opponent in the top band: name, state and face-down cards only. */
export function OpponentChip({ player, active, owed, isHost, burst }: Props) {
  const t = useTranslations("game.opponents")
  const cards = t("cards", { count: player.handCount })
  const status = player.eliminated
    ? t("eliminated")
    : player.isAway
      ? t("away")
      : active
        ? t("playing")
        : null

  return (
    <article
      className={styles.chip}
      data-chip
      data-anchor={`player:${player.id}`}
      data-burst={burst !== undefined || undefined}
      data-active={active || undefined}
      data-away={player.isAway || undefined}
      data-eliminated={player.eliminated || undefined}
      aria-current={active ? "true" : undefined}
    >
      {burst !== undefined && <Explosion key={burst} />}
      <span className={styles.tags}>
        {isHost && <span className={styles.tag}>{t("host")}</span>}
        {player.isBot && <span className={styles.tag}>{t("bot")}</span>}
        {owed > 1 && (
          <span className={styles.tag} data-tone="turns">
            {t("turns", { count: owed })}
          </span>
        )}
      </span>
      <Avatar id={player.avatar} name={player.name} size="sm" decorative />
      <span className={styles.body}>
        <span className={styles.name} title={player.name}>
          {player.name}
        </span>
        <span className={styles.sub}>
          {status ?? cards}
          {status && !player.eliminated && (
            <span className="visually-hidden">{t("alsoCards", { cards })}</span>
          )}
        </span>
        {!player.eliminated && player.handCount > 0 && (
          <span className={styles.backs} aria-hidden="true">
            {Array.from(
              { length: Math.min(player.handCount, MAX_BACKS) },
              (_, i) => (
                <i key={i} className={styles.back} data-back />
              ),
            )}
          </span>
        )}
      </span>
    </article>
  )
}
