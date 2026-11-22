"use client"

import type { GameView } from "@boom/engine"
import { useLayoutEffect, useRef, useState } from "react"
import { newEntries } from "./cardMoves"

export type Bursts = {
  /** Who just exploded, with the journal entry that said so. */
  explosions: Record<string, number>
  /** The journal entry of the last Contrordre played, if any. */
  stamp: number | null
}

const NONE: Bursts = { explosions: {}, stamp: null }

/**
 * The explosions and Contrordres the journal announced since this screen
 * opened: what was already in it at first sight sets nothing off. A new
 * game, or a gap in the journal, clears them.
 */
export function useLogBursts(game: GameView | undefined): Bursts {
  const [bursts, setBursts] = useState<Bursts>(NONE)
  const previous = useRef(game)

  // Before paint, so the burst starts with the state that shows the outcome.
  useLayoutEffect(() => {
    const prev = previous.current
    previous.current = game
    if (!prev || !game || prev === game) return
    const entries = newEntries(prev, game)
    // Another game, or a gap: what was going on is over.
    if (entries === null) return setBursts(NONE)
    const exploded = entries.flatMap(({ seq, event }) =>
      event.type === "exploded" ? [[event.by, seq] as const] : [],
    )
    const stamp = entries
      .filter((e) => e.event.type === "countered")
      .at(-1)?.seq
    if (exploded.length === 0 && stamp === undefined) return
    setBursts((current) => ({
      explosions: { ...current.explosions, ...Object.fromEntries(exploded) },
      stamp: stamp ?? current.stamp,
    }))
  }, [game])

  return bursts
}
