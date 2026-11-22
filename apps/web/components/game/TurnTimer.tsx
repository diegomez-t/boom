"use client"

import { TURN_COUNTDOWN_S } from "@boom/protocol"
import { useTranslations } from "next-intl"
import { remainingMs } from "@/lib/clock"
import { useNow } from "@/lib/useNow"
import { Countdown } from "./Countdown"
import styles from "./TurnTimer.module.css"

type Props = {
  /** Server date at which the current turn ends; null without a timer. */
  turnEndsAt: number | null
  offset: number
}

const COUNTDOWN_MS = TURN_COUNTDOWN_S * 1000

/** A ring for the last seconds of the turn, hidden before them. */
export function TurnTimer({ turnEndsAt, offset }: Props) {
  const t = useTranslations("game.timer")
  const now = useNow(
    250,
    turnEndsAt !== null,
    turnEndsAt === null ? undefined : turnEndsAt - offset,
  )
  if (turnEndsAt === null) return null
  if (remainingMs(turnEndsAt, offset, now) > COUNTDOWN_MS) return null
  return (
    <span className={styles.timer}>
      <Countdown
        endsAt={turnEndsAt}
        offset={offset}
        totalMs={COUNTDOWN_MS}
        label={(seconds) => t("turn", { seconds })}
      />
    </span>
  )
}
