"use client"

import { useTranslations } from "next-intl"
import { remainingMs } from "@/lib/clock"
import { useNow } from "@/lib/useNow"
import styles from "./Countdown.module.css"

type Props = {
  /** Server date at which the time runs out. */
  endsAt: number
  /** Server clock minus ours (see useConnection). */
  offset: number
  /** The full duration: a full ring. */
  totalMs: number
  /** Spoken label; defaults to « Encore N secondes ». */
  label?: (seconds: number) => string
}

/** The ring's length, as its pathLength: the dash offset reads in percent. */
const FULL = 100

/** Seconds left inside a ring that empties, refreshed every 100 ms. */
export function Countdown({ endsAt, offset, totalMs, label }: Props) {
  const t = useTranslations("game.timer")
  // On our clock, the time runs out at endsAt - offset: stop ticking there.
  const now = useNow(100, true, endsAt - offset)
  const left = remainingMs(endsAt, offset, now)
  const seconds = Math.ceil(left / 1000)
  const share = totalMs > 0 ? Math.min(left, totalMs) / totalMs : 0
  // Rounded to keep the attribute short and stable.
  const gone = Math.round((1 - share) * FULL * 100) / 100

  return (
    <span
      className={styles.countdown}
      role="timer"
      aria-label={label ? label(seconds) : t("left", { seconds })}
      data-low={seconds <= 3 || undefined}
    >
      <svg className={styles.ring} viewBox="0 0 36 36" aria-hidden="true">
        <circle className={styles.track} cx="18" cy="18" r="15" />
        <circle
          className={styles.progress}
          data-progress
          cx="18"
          cy="18"
          r="15"
          pathLength={FULL}
          strokeDasharray={FULL}
          strokeDashoffset={gone}
          transform="rotate(-90 18 18)"
        />
      </svg>
      <span className={styles.seconds} aria-hidden="true">
        {seconds}
      </span>
    </span>
  )
}
