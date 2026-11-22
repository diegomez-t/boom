import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/**
 * A rubber stamp and its imprint, a struck-through ring in the family
 * colour (a sign every language reads, so no word to translate).
 */
export function Contrordre() {
  return (
    <g>
      <Wobble>
        <circle
          className={styles.paper}
          cx="100"
          cy="66"
          r="15"
          strokeWidth="2.4"
        />
        <path
          className={styles.paper}
          d="M92 80 L90 116 H110 L108 80"
          strokeWidth="2.4"
        />
        <path d="M100 82 V114" strokeWidth="1" />
        <path
          className={styles.paper}
          d="M66 116 H134 L138 136 H62 Z"
          strokeWidth="2.4"
        />
        <path
          className={styles.paper}
          d="M60 136 H140 V146 H60 Z"
          strokeWidth="2.2"
        />
        <path
          d="M70 120 l-2 12 M82 120 l-1 12 M94 120 v12 M106 120 v12 M118 120 l1 12 M130 120 l2 12"
          strokeWidth="0.9"
        />
        <path d="M104 70 a6 6 0 0 0 4 -8 M106 86 l1 26" strokeWidth="1" />
        <g className={styles.hatch}>
          <path d="M56 252 H144" />
          <path d="M66 257 H134" />
        </g>
      </Wobble>
      <Wobble className={styles.accentStroke}>
        <circle cx="100" cy="206" r="36" strokeWidth="2.8" />
        <circle cx="100" cy="206" r="30" strokeWidth="1" />
        <path d="M79 227 L121 185" strokeWidth="5" />
        <path
          d="M62 172 l-4 -4 M140 178 l5 -3 M58 236 l-5 3 M144 240 l4 4"
          strokeWidth="1.4"
        />
      </Wobble>
      <g className={styles.accent}>
        <circle cx="70" cy="184" r="1.4" />
        <circle cx="134" cy="226" r="1.6" />
        <circle cx="122" cy="168" r="1.1" />
        <circle cx="80" cy="240" r="1.2" />
      </g>
    </g>
  )
}
