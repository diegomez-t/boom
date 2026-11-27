"use client"

import {
  CARD_FAMILY,
  type CardFamily,
  type CardKind,
  COUNTER_WINDOW_MS,
  type GameView,
  type PendingView,
} from "@boom/engine"
import { useTranslations } from "next-intl"
import { InkButton } from "@/components/ink/InkButton"
import { cardNameKey } from "@/lib/cards"
import type { Translate } from "@/lib/logText"
import { Countdown } from "./Countdown"
import styles from "./CounterBanner.module.css"
import { Stamp } from "./Stamp"

type Window = Extract<PendingView, { type: "counter-window" }>

type Props = {
  /** Null while no window is open: the banner stays as an empty live region. */
  pending: Window | null
  view: GameView
  offset: number
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  /** Plays this Contrordre from my hand. */
  onCounter: (cardId: string) => void
  onPass: () => void
  /** The journal entry of the last Contrordre seen played. */
  stamp?: number | null
}

/** Stands in for the card's name while translating, to cut the sentence. */
const MARK = "\u0000"

/**
 * Whoever plays after `id`, skipping the eliminated: mirrors the engine's
 * `nextPlayerAfter` (turn.ts), which Patate Chaude uses to pick its victim.
 */
function nextAfter(view: GameView, id: string): string | undefined {
  const seats = view.players
  const index = seats.findIndex((p) => p.id === id)
  for (let step = 1; step < seats.length; step++) {
    const player = seats[(index + step) % seats.length]
    if (player && !player.eliminated) return player.id
  }
  return undefined
}

/** The play in one sentence, with what it will do to me if I am its target. */
function describe(pending: Window, view: GameView, t: Translate) {
  const { play } = pending
  const me = view.viewerId
  const name = (id: string) =>
    id === me
      ? t("game.log.you")
      : (view.players.find((p) => p.id === id)?.name ?? t("game.log.someone"))
  const who = play.by === me ? "me" : "other"
  const combo = play.effect === "pair" || play.effect === "brelan"
  const card = combo
    ? t(`game.log.combo.${play.effect}`)
    : t(cardNameKey(play.effect as CardKind))
  const family: CardFamily = combo
    ? "vol"
    : CARD_FAMILY[play.effect as CardKind]
  const named = play.named ? t(cardNameKey(play.named)) : ""
  const key = combo ? play.effect : play.targetId ? "playOn" : "play"
  const sentence = t(`game.counter.${key}.${who}`, {
    name: name(play.by),
    target: play.targetId ? name(play.targetId) : "",
    card: MARK,
    named,
  })

  // Patate Chaude has no target: the danger goes to the next player.
  const hit =
    play.effect === "patate-chaude" ? nextAfter(view, play.by) : play.targetId
  const consequence =
    hit !== me
      ? null
      : play.effect === "colis-piege" || play.effect === "patate-chaude"
        ? t("game.counter.consequence.turns", { owed: view.turnsOwed + 1 })
        : play.effect === "tribut" ||
            play.effect === "pair" ||
            play.effect === "brelan"
          ? t(`game.counter.consequence.${play.effect}`, { named })
          : null

  const text = consequence
    ? t("game.counter.withConsequence", { play: sentence, consequence })
    : t("game.counter.sentence", { play: sentence })
  const [before = "", ...rest] = text.split(MARK)
  const kind = combo ? undefined : (play.effect as CardKind)
  return { before, card, after: rest.join(card), family, kind }
}

/** Who countered last, and whether the play now stands or falls. */
function status(pending: Window, view: GameView, t: Translate) {
  const last = pending.counters.at(-1)
  if (!last) return null
  const key = pending.counters.length % 2 === 1 ? "cancelled" : "restored"
  const name =
    view.players.find((p) => p.id === last)?.name ?? t("game.log.someone")
  return t(`game.counter.${key}.${last === view.viewerId ? "me" : "other"}`, {
    name,
  })
}

/**
 * The Contrordre window, shown to everyone: the play, a ring countdown, and
 * Contrordre / Laisser passer for whoever can still answer with a Contrordre.
 * Always mounted: its live region must exist before a window opens for the
 * first sentence to be announced.
 */
export function CounterBanner({
  pending,
  view,
  offset,
  busy = false,
  onCounter,
  onPass,
  stamp = null,
}: Props) {
  const t = useTranslations()
  const me = view.viewerId
  const contrordre = view.players
    .find((p) => p.id === me)
    ?.hand?.find((c) => c.kind === "contrordre")
  const canAnswer =
    pending !== null &&
    contrordre !== undefined &&
    pending.eligible.includes(me) &&
    !pending.passed.includes(me)
  const line = pending && describe(pending, view, t)
  const after = pending && status(pending, view, t)

  return (
    <section
      className={pending ? styles.banner : "visually-hidden"}
      aria-label={pending ? t("game.counter.label") : undefined}
    >
      {pending && (
        <span className={styles.ring}>
          <Countdown
            endsAt={pending.endsAt}
            offset={offset}
            totalMs={COUNTER_WINDOW_MS}
          />
        </span>
      )}
      <p className={styles.text} aria-live="polite">
        {line && (
          <>
            {line.before}
            <span
              className={styles.card}
              data-family={line.family}
              data-kind={line.kind}
            >
              {line.card}
            </span>
            {line.after}
          </>
        )}
        {after && <span className={styles.status}> {after}</span>}
      </p>
      {/* Only for a Contrordre of this window: a new one has none yet. */}
      {stamp !== null && pending && pending.counters.length > 0 && (
        <Stamp key={stamp} />
      )}
      {canAnswer && (
        <span className={styles.actions}>
          <InkButton
            variant="primary"
            className={styles.ocre}
            disabled={busy}
            onClick={() => onCounter(contrordre.id)}
          >
            {t("game.counter.counter")}
          </InkButton>
          <InkButton variant="ghost" disabled={busy} onClick={onPass}>
            {t("game.counter.pass")}
          </InkButton>
        </span>
      )}
    </section>
  )
}
