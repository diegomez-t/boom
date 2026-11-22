import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A spyglass on its tripod: the lens and its glints in the family colour. */
export function LongueVue() {
  return (
    <g>
      <Wobble>
        <path
          d="M100 176 L68 252 M100 176 L132 252 M100 176 L100 258"
          strokeWidth="2.2"
        />
        <g transform="rotate(-24 100 160)">
          <rect
            className={styles.paper}
            x="28"
            y="152"
            width="22"
            height="16"
            strokeWidth="2.2"
          />
          <rect
            className={styles.paper}
            x="50"
            y="148"
            width="42"
            height="24"
            strokeWidth="2.4"
          />
          <rect
            className={styles.paper}
            x="92"
            y="144"
            width="44"
            height="32"
            strokeWidth="2.4"
          />
          <rect
            className={styles.paper}
            x="136"
            y="139"
            width="36"
            height="42"
            strokeWidth="2.6"
          />
          <path d="M56 166 H90 M98 170 H134 M142 175 H170" strokeWidth="1" />
          <path d="M60 162 H90 M100 166 H134 M144 171 H170" strokeWidth="0.8" />
          <ellipse
            className={styles.accent}
            cx="172"
            cy="160"
            rx="6"
            ry="21"
            strokeWidth="2.2"
          />
        </g>
      </Wobble>
      <Wobble className={styles.accentStroke}>
        <path
          d="M168 92 L182 80 M174 102 L186 99 M160 86 L164 70"
          strokeWidth="1.6"
        />
      </Wobble>
    </g>
  )
}
