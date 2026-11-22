"use client"

import { createContext, type ReactNode, useContext } from "react"
import styles from "../PlayingCard.module.css"

/**
 * Each card SVG gets its own id (from useId) so its defs never collide with
 * another card's: a hand, the ashes and a dialog can show many cards at once,
 * and a duplicated global id breaks as soon as the first copy is hidden.
 */
const CardIdContext = createContext("card")

export const CardIdProvider = CardIdContext.Provider

/** An id unique to the current card, for a clip path or another def. */
export function useArtId(name: string): string {
  return `${useContext(CardIdContext)}-${name}`
}

/** The engraver's shaky line, defined once per card SVG. */
export function CardDefs({ id }: { id: string }) {
  return (
    <defs>
      <filter id={`${id}-wobble`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.035"
          numOctaves={2}
          seed={3}
          result="noise"
        />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale={2.6} />
      </filter>
    </defs>
  )
}

type WobbleProps = {
  children: ReactNode
  /** Ink line by default; `styles.accentStroke` for the coloured details. */
  className?: string
}

/** A group drawn by hand: round ink strokes through the wobble filter. */
export function Wobble({ children, className = styles.line }: WobbleProps) {
  return (
    <g filter={`url(#${useArtId("wobble")})`} className={className}>
      {children}
    </g>
  )
}
