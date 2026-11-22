import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

const TURNS = [134, 141, 148, 155, 162, 169, 176, 183, 190, 197, 204, 211, 218]

/** A spool of thread, its loose end running to a needle. Ink only. */
export function BobineDeFil() {
  return (
    <Wobble>
      <g className={styles.hatch}>
        <path d="M34 246 H166" />
        <path d="M46 251 H154" />
      </g>
      {/* bottom flange */}
      <path
        className={styles.paper}
        d="M56 224 V232 A 44 12 0 0 0 144 232 V224"
        strokeWidth="2.4"
      />
      <ellipse
        className={styles.paper}
        cx="100"
        cy="224"
        rx="44"
        ry="12"
        strokeWidth="2.4"
      />
      {/* wound thread */}
      <path
        className={styles.paper}
        d="M66 124 V224 H134 V124 Z"
        strokeWidth="2.4"
      />
      {TURNS.map((y) => (
        <path
          key={y}
          d={`M66 ${y} Q 100 ${y + 9} 134 ${y - 3}`}
          strokeWidth="0.9"
        />
      ))}
      <path d="M124 130 V222 M128 128 V222 M131 127 V222" strokeWidth="0.8" />
      {/* top flange with its hole */}
      <path
        className={styles.paper}
        d="M56 118 V126 A 44 12 0 0 0 144 126 V118"
        strokeWidth="2.4"
      />
      <ellipse
        className={styles.paper}
        cx="100"
        cy="118"
        rx="44"
        ry="12"
        strokeWidth="2.4"
      />
      <ellipse className={styles.ink} cx="100" cy="118" rx="9" ry="3.4" />
      <path d="M68 116 Q 100 104 132 116" strokeWidth="0.8" />
      <path
        d="M128 232 l4 -1 M120 236 l4 -1 M136 228 l3 -2"
        strokeWidth="0.8"
      />
      {/* loose end and the needle */}
      <path
        d="M134 170 C 160 170, 172 150, 160 138 C 150 128, 140 146, 154 158 C 170 172, 176 206, 162 226 C 156 236, 150 238, 146 240"
        strokeWidth="1.6"
      />
      <path
        className={styles.paper}
        d="M150 240 L 186 236 L 150 242 Z"
        strokeWidth="1.6"
      />
      <ellipse cx="155" cy="240.6" rx="2.6" ry="0.9" strokeWidth="0.8" />
    </Wobble>
  )
}
