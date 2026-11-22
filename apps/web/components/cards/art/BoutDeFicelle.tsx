import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** One stretch of rope: ink outline, paper core (later stretches lie on top). */
function Rope({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth="7" />
      <path className={styles.paperStroke} d={d} strokeWidth="3.6" />
    </>
  )
}

/** A piece of string curled in a loose loop, frayed ends. Ink only. */
export function BoutDeFicelle() {
  return (
    <Wobble>
      <g className={styles.hatch}>
        <path d="M28 240 H172" />
        <path d="M42 245 H158" />
      </g>
      <path d="M40 232 C 70 236, 130 236, 164 228" strokeWidth="0.8" />
      <Rope d="M34 222 C 52 228, 72 214, 86 194 C 100 174, 118 150, 132 132" />
      <Rope d="M132 132 C 146 110, 132 88, 110 94 C 88 100, 86 128, 100 150 C 114 172, 140 204, 168 214" />
      <path d="M34 222 l-8 -4 M34 222 l-9 1 M34 222 l-6 6" strokeWidth="1" />
      <path d="M168 214 l8 -2 M168 214 l7 5 M168 214 l3 8" strokeWidth="1" />
      <path
        d="M48 220 l3 5 M64 214 l4 4 M78 202 l5 2 M94 182 l5 2 M112 160 l5 2 M126 140 l5 3 M138 112 l5 0 M124 94 l1 5 M100 102 l4 3 M92 124 l5 -1 M106 160 l4 -3 M126 186 l3 -4 M150 206 l2 -5"
        strokeWidth="0.9"
      />
    </Wobble>
  )
}
