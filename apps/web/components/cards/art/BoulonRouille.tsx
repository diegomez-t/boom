import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A rusty bolt, ink only. */
export function BoulonRouille() {
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M60 246 H140" />
          <path d="M70 251 H130" />
        </g>
        <path
          className={styles.paper}
          d="M66 92 L134 92 L138 104 L134 124 L66 124 L62 104 Z"
          strokeWidth="2.6"
        />
        <path d="M88 92 V124 M112 92 V124" strokeWidth="1.6" />
        <path
          d="M116 96 V120 M120 96 V120 M124 96 V120 M128 96 V120"
          strokeWidth="0.9"
        />
        <path
          className={styles.paper}
          d="M86 124 V230 Q100 238 114 230 V124"
          strokeWidth="2.6"
        />
        <path
          d="M86 136 L114 128 M86 148 L114 140 M86 160 L114 152 M86 172 L114 164 M86 184 L114 176 M86 196 L114 188 M86 208 L114 200 M86 220 L114 212"
          strokeWidth="1.3"
        />
      </Wobble>
      <g className={styles.ink}>
        <circle cx="76" cy="112" r="1.3" />
        <circle cx="96" cy="104" r="1" />
        <circle cx="104" cy="180" r="1.2" />
        <circle cx="92" cy="200" r="1" />
        <circle cx="108" cy="146" r="1" />
      </g>
    </g>
  )
}
