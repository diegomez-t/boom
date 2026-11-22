import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

const EDGES = [4, 8, 12, 16, 20]

/** A deck with arrows whirling around it: the arrows in colour. */
export function GrandChambard() {
  return (
    <g>
      {/* the arrow passing behind the deck */}
      <Wobble className={styles.accentStroke}>
        <path
          d="M168 164 C 162 132, 100 118, 58 132 C 44 137, 34 144, 32 154"
          strokeWidth="2.4"
        />
        <path d="M32 154 L28 142 M32 154 L42 147" strokeWidth="2.4" />
      </Wobble>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M44 240 H156" />
          <path d="M56 245 H144" />
        </g>
        {/* the deck: two faces showing card edges, a hatched back on top */}
        <path
          className={styles.paper}
          d="M60 160 L98 178 V200 L60 182 Z"
          strokeWidth="2.4"
        />
        <path
          className={styles.paper}
          d="M98 178 L142 160 V182 L98 200 Z"
          strokeWidth="2.4"
        />
        {EDGES.map((k) => (
          <path
            key={k}
            d={`M60 ${160 + k} L98 ${178 + k} L142 ${160 + k}`}
            strokeWidth="0.8"
          />
        ))}
        <path
          className={styles.paper}
          d="M60 160 L104 142 L142 160 L98 178 Z"
          strokeWidth="2.4"
        />
        <path d="M70 160 L104 146 L132 160 L98 174 Z" strokeWidth="1" />
        <path
          d="M80 156 L112 168 M90 152 L120 164 M98 148 L124 158 M80 164 L112 150 M88 168 L120 154"
          strokeWidth="0.7"
        />
        {/* a card flung off the top */}
        <g transform="rotate(28 150 84)">
          <rect
            className={styles.paper}
            x="134"
            y="62"
            width="30"
            height="44"
            rx="3"
            strokeWidth="2"
          />
          <rect
            x="138"
            y="66"
            width="22"
            height="36"
            rx="2"
            strokeWidth="0.7"
          />
        </g>
        <path d="M124 104 l-6 6 M132 112 l-4 8 M116 98 l-8 2" strokeWidth="1" />
      </Wobble>
      {/* the arrow sweeping in front */}
      <Wobble className={styles.accentStroke}>
        <path
          d="M30 176 C 34 206, 100 222, 146 206 C 160 201, 168 192, 170 182"
          strokeWidth="2.6"
        />
        <path d="M170 182 L162 190 M170 182 L174 194" strokeWidth="2.6" />
        <path d="M50 70 C 66 52, 92 50, 104 62" strokeWidth="1.6" />
        <path d="M104 62 L94 60 M104 62 L102 52" strokeWidth="1.6" />
      </Wobble>
    </g>
  )
}
