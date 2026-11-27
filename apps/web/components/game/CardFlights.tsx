"use client"

import type { GameView } from "@boom/engine"
import { useLayoutEffect, useRef, useState } from "react"
import { CardBack } from "@/components/cards/CardBack"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { type Anchor, type CardMove, cardMoves, toMs } from "@/lib/cardMoves"
import styles from "./CardFlights.module.css"

/**
 * A move on its way; `order` staggers the moves of one update. An `under`
 * flight stays put on the Tas de cendres: the card that was on top, shown
 * until the last card flying there lands (`order` more staggers).
 */
type Flight = CardMove & { key: number; order: number; under?: boolean }

const anchorName = (target: Anchor) =>
  typeof target === "string" ? target : `player:${target.player}`

const anchor = (target: Anchor) =>
  document.querySelector<HTMLElement>(
    `[data-anchor="${CSS.escape(anchorName(target))}"]`,
  )

const pile = (target: Anchor) => typeof target === "string"

/** A box worth flying from or to: on screen and not collapsed away. */
const box = (element: HTMLElement | null | undefined) => {
  const rect = element?.getBoundingClientRect()
  return rect && rect.width > 0 && rect.height > 0 ? rect : null
}

/**
 * Where the ghost lands, and what stays hidden until it does: the new top
 * card of the Tas de cendres, or my new card in its own slot. A hand or a
 * chip stays in view.
 */
function landing(move: CardMove) {
  const place = anchor(move.to)
  if (move.to === "ashes") {
    const top = place?.firstElementChild as HTMLElement | null | undefined
    return { place, hide: top, exact: true }
  }
  const slot =
    move.card &&
    place?.querySelector<HTMLElement>(
      `[data-card="${CSS.escape(move.card.id)}"]`,
    )
  if (slot) return { place: slot, hide: slot, exact: true }
  return { place, hide: null, exact: false }
}

/**
 * The ghost over `rect`, centred: card-sized boxes (piles, a slot) are
 * matched exactly; a hand or a chip gets a card no larger than the ghost.
 */
function over(rect: DOMRect, width: number, height: number, exact: boolean) {
  const fit = Math.min(rect.width / width, rect.height / height)
  const scale = exact ? fit : Math.min(fit, 1)
  const x = rect.left + (rect.width - width * scale) / 2
  const y = rect.top + (rect.height - height * scale) / 2
  return `translate(${x}px, ${y}px) scale(${scale})`
}

/** Durations and easing come from the design tokens. */
function motion() {
  const css = getComputedStyle(document.documentElement)
  return {
    duration: toMs(css.getPropertyValue("--dur-slow")) || 480,
    stagger: toMs(css.getPropertyValue("--dur-fast")) || 120,
    easing: css.getPropertyValue("--ease-out").trim() || "ease-out",
  }
}

/**
 * Cards travelling between the piles and the hands: each move read from the
 * journal becomes a ghost card flying from its real place to its real
 * destination. Nothing flies under reduced motion.
 */
export function CardFlights({ game }: { game: GameView }) {
  const [flights, setFlights] = useState<Flight[]>([])
  const previous = useRef(game)
  const count = useRef(0)

  // A layout effect: the flight (which hides a card at its destination)
  // must exist before the browser paints the new state.
  useLayoutEffect(() => {
    const prev = previous.current
    previous.current = game
    if (prev === game) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const moves = cardMoves(prev, game)
    if (moves.length === 0) return
    const flying = moves.map((move, order) => ({
      ...move,
      order,
      key: count.current++,
    }))
    // The card the new ones cover stays in view while they fly in.
    const last = flying.filter((flight) => flight.to === "ashes").at(-1)
    const under: Flight[] =
      last && prev.ashesTop
        ? [
            {
              from: "ashes",
              to: "ashes",
              card: prev.ashesTop,
              order: last.order,
              under: true,
              key: count.current++,
            },
          ]
        : []
    setFlights((current) => [...current, ...under, ...flying])
  }, [game])

  const land = (key: number) =>
    setFlights((current) => current.filter((flight) => flight.key !== key))

  return (
    <div className={styles.layer} aria-hidden="true" data-flights>
      {flights.map((flight) => (
        <CardFlight
          key={flight.key}
          flight={flight}
          onLand={() => land(flight.key)}
        />
      ))}
    </div>
  )
}

function CardFlight({
  flight,
  onLand,
}: {
  flight: Flight
  onLand: () => void
}) {
  const ref = useRef<HTMLSpanElement>(null)
  // The flight is set up once; the latest callback ends it.
  const landed = useRef(onLand)
  landed.current = onLand

  // Before the first paint: the ghost never shows anywhere but on its path.
  useLayoutEffect(() => {
    const ghost = ref.current
    const from = box(anchor(flight.from))
    const { place, hide, exact } = landing(flight)
    const to = box(place)
    if (!ghost || !from || !to) return landed.current()

    const { width, height } = ghost.getBoundingClientRect()
    const { duration, stagger, easing } = motion()
    const delay = flight.order * stagger
    const start = over(from, width, height, pile(flight.from))
    const end = over(to, width, height, exact)
    // An under card holds still (two equal keyframes: a lone one would
    // slide it in from the layer's top-left corner); a flying one leaves a
    // pile (card-sized) or a hand (its card has no slot any more) and hides
    // its landing spot.
    const run = flight.under
      ? ghost.animate(
          [
            { opacity: 1, transform: end },
            { opacity: 1, transform: end },
          ],
          {
            duration: duration + delay,
            fill: "both",
          },
        )
      : ghost.animate(
          [
            { opacity: 1, transform: start },
            { opacity: 1, transform: end },
          ],
          { duration, delay, easing, fill: "both" },
        )
    const hidden = flight.under
      ? undefined
      : hide?.animate([{ opacity: 0 }, { opacity: 0 }], {
          duration: duration + delay,
        })
    // Cancelled on unmount: nothing waits on its end.
    hidden?.finished.catch(() => undefined)
    let live = true
    run.finished.then(
      () => live && landed.current(),
      () => undefined,
    )
    return () => {
      live = false
      run.cancel()
      hidden?.cancel()
    }
  }, [flight])

  return (
    <span
      ref={ref}
      className={styles.ghost}
      data-under={flight.under || undefined}
    >
      {flight.card ? <PlayingCard card={flight.card} /> : <CardBack />}
    </span>
  )
}
