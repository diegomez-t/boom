"use client"

import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { cardEffectKey, cardNameKey } from "@/lib/cards"
import { remainingMs } from "@/lib/clock"
import type { Selection } from "@/lib/selection"
import styles from "./ActionBar.module.css"

type Props = {
  /** "mine": my turn; "other": someone else's; "over": game finished. */
  turn: "mine" | "other" | "over"
  /** Whose turn it is, when it is not mine. */
  currentName: string
  /** A pending action (Contrordre window, Tribut…) holds the turn. */
  held: boolean
  selection: Selection
  turnEndsAt: number | null
  offset: number
  onPlay: () => void
  onDraw: () => void
}

/** The current time, refreshed every second while `ticking`. */
function useNow(ticking: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!ticking) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [ticking])
  return now
}

/** m:ss */
function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** Turn and timer, a hint for the current selection, Jouer and Piocher. */
export function ActionBar({
  turn,
  currentName,
  held,
  selection,
  turnEndsAt,
  offset,
  onPlay,
  onDraw,
}: Props) {
  const t = useTranslations()
  const now = useNow(turn === "mine" && turnEndsAt !== null)
  const free = turn === "mine" && !held
  const playable =
    selection.kind === "play" && !selection.needsTarget && !selection.needsName

  const hint = (() => {
    if (turn === "over") return ""
    if (held) return t("game.hint.pending")
    if (turn === "other") return t("game.hint.wait", { name: currentName })
    if (selection.kind === "none") return t("game.hint.choose")
    if (selection.kind === "invalid")
      return t(`game.invalid.${selection.reason}`)
    if (selection.needsName) return t("game.hint.needsTargetAndName")
    if (selection.needsTarget) return t("game.hint.needsTarget")
    if (selection.effect === "pair" || selection.effect === "brelan") return ""
    return t(cardEffectKey(selection.effect))
  })()

  let label = t("game.actions.play")
  if (selection.kind === "play") {
    if (selection.effect === "pair") label = t("game.actions.playPair")
    else if (selection.effect === "brelan") label = t("game.actions.playBrelan")
    else
      label = t("game.actions.playCard", {
        card: t(cardNameKey(selection.effect)),
      })
  }

  return (
    <section className={styles.bar} aria-label={t("game.actions.label")}>
      <p className={styles.turn} data-mine={turn === "mine" || undefined}>
        {turn === "over"
          ? t("game.turn.over")
          : turn === "other"
            ? t("game.turn.other", { name: currentName })
            : turnEndsAt === null
              ? t("game.turn.mine")
              : t("game.turn.mineTimed", {
                  time: clock(remainingMs(turnEndsAt, offset, now)),
                })}
      </p>
      <p className={styles.hint} aria-live="polite">
        {hint}
      </p>
      <div className={styles.buttons}>
        <InkButton
          variant="primary"
          disabled={!free || !playable}
          onClick={onPlay}
        >
          {label}
        </InkButton>
        <InkButton disabled={!free} onClick={onDraw}>
          {t("game.actions.draw")}
        </InkButton>
      </div>
    </section>
  )
}
