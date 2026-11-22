import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A steaming potato: the steam in the family colour. */
export function PatateChaude() {
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M50 238 H150" />
          <path d="M62 243 H138" />
        </g>
        <path
          className={styles.paper}
          d="M54 178 C50 140 86 120 114 126 C148 133 156 168 146 196 C136 224 96 232 72 218 C58 210 55 194 54 178 Z"
          strokeWidth="2.6"
        />
        <path
          d="M120 206 l8 -8 M110 214 l14 -14 M100 220 l18 -18 M92 222 l20 -20 M84 222 l14 -14 M132 196 l6 -6"
          strokeWidth="1"
        />
        <path
          d="M82 158 q4 -3 8 0 M118 150 q4 -3 8 0 M100 184 q4 -3 8 0 M74 192 q3 -2 6 0"
          strokeWidth="1.4"
        />
      </Wobble>
      <Wobble className={styles.accentStroke}>
        <g strokeWidth="2.2">
          <path d="M82 112 c-7 -8 7 -14 0 -22 c-7 -8 7 -14 0 -22" />
          <path d="M104 106 c-7 -8 7 -14 0 -22 c-7 -8 7 -14 0 -22 c-5 -6 3 -10 0 -14" />
          <path d="M126 112 c-7 -8 7 -14 0 -22 c-7 -8 7 -14 0 -22" />
        </g>
      </Wobble>
    </g>
  )
}
