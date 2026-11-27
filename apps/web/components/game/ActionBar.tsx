"use client"

import { useTranslations } from "next-intl"
import { InkButton } from "@/components/ink/InkButton"
import { cardEffectKey, cardNameKey } from "@/lib/cards"
import { remainingMs } from "@/lib/clock"
import type { Selection } from "@/lib/selection"
import { useNow } from "@/lib/useNow"
import styles from "./ActionBar.module.css"
import { TurnTimer } from "./TurnTimer"

type Props = {
  /** "mine": my turn; "other": someone else's; "over": game finished. */
  turn: "mine" | "other" | "over"
  /** Whose turn it is, when it is not mine. */
  currentName: string
  /** Turns the current player still owes, this one included. */
  turnsOwed: number
  /** I am out of the game: the bar only says whose turn it is. */
  out?: boolean
  /** A pending action (Contrordre window, Tribut…) holds the turn. */
  held: boolean
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  /** What the bar says while held (who is choosing). */
  heldHint: string
  selection: Selection
  turnEndsAt: number | null
  offset: number
  onPlay: () => void
  onDraw: () => void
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
  turnsOwed,
  out = false,
  held,
  busy = false,
  heldHint,
  selection,
  turnEndsAt,
  offset,
  onPlay,
  onDraw,
}: Props) {
  const t = useTranslations()
  // Restarts with each turn's deadline: a stale clock would show more time
  // than the turn has, and a tick out of step with the seconds skips one.
  const now = useNow(
    250,
    turn === "mine" && turnEndsAt !== null,
    turnEndsAt === null ? undefined : turnEndsAt - offset,
  )
  const free = turn === "mine" && !held && !busy
  // Targets and named cards are chosen in pickers once Jouer is pressed.
  const playable = selection.kind === "play"

  const hint = (() => {
    if (turn === "over" || out) return ""
    if (held) return heldHint
    if (turn === "other") return t("game.hint.wait", { name: currentName })
    if (selection.kind === "none") return t("game.hint.choose")
    if (selection.kind === "invalid")
      return t(`game.invalid.${selection.reason}`)
    if (selection.effect === "brelan") return t("game.hint.needsTargetAndName")
    if (selection.effect === "pair") return t("game.hint.needsTarget")
    return t(cardEffectKey(selection.effect))
  })()

  const mine = (() => {
    const time =
      turnEndsAt === null ? null : clock(remainingMs(turnEndsAt, offset, now))
    if (turnsOwed > 1) {
      return time === null
        ? t("game.turn.mineOwed", { owed: turnsOwed })
        : t("game.turn.mineOwedTimed", { owed: turnsOwed, time })
    }
    return time === null
      ? t("game.turn.mine")
      : t("game.turn.mineTimed", { time })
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
        {turn !== "over" && (
          <TurnTimer turnEndsAt={turnEndsAt} offset={offset} />
        )}
        {turn === "over"
          ? t("game.turn.over")
          : turn === "other"
            ? t("game.turn.other", { name: currentName })
            : mine}
      </p>
      <p className={styles.hint} aria-live="polite">
        {hint}
      </p>
      {!out && (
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
      )}
    </section>
  )
}
