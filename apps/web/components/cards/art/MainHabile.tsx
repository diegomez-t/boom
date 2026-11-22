import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

const FAN = [-22, 0, 22]

/** Fingertips showing past the right card, normal to its edge. */
const FINGERTIPS = [
  { x: 137.7, y: 187.5 },
  { x: 142.5, y: 175.4 },
  { x: 147.4, y: 163.4 },
]

/** A hand holding three cards in a fan: their diamonds in colour. */
export function MainHabile() {
  return (
    <g>
      <Wobble>
        {/* hand behind the cards, fingertips showing on the right */}
        <path
          className={styles.paper}
          d="M78 238 C 72 220, 74 196, 88 178 L 118 172 C 134 182, 136 214, 126 238 Z"
          strokeWidth="2.4"
        />
        {FINGERTIPS.map(({ x, y }) => (
          <ellipse
            key={y}
            className={styles.paper}
            cx={x}
            cy={y}
            rx="8"
            ry="5"
            transform={`rotate(21.5 ${x} ${y})`}
            strokeWidth="2"
          />
        ))}
        {FAN.map((angle) => (
          <g key={angle} transform={`rotate(${angle} 100 206)`}>
            <rect
              className={styles.paper}
              x="76"
              y="110"
              width="48"
              height="76"
              rx="5"
              strokeWidth="2.2"
            />
            <rect
              x="81"
              y="115"
              width="38"
              height="66"
              rx="3"
              strokeWidth="0.8"
            />
            <path d="M116 120 V176 M112 120 V176" strokeWidth="0.7" />
          </g>
        ))}
      </Wobble>
      <g className={styles.accent}>
        {FAN.map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 100 206)`}
            d="M100 134 L108 146 L100 158 L92 146 Z"
          />
        ))}
      </g>
      <Wobble>
        {/* the thumb pressing on the cards */}
        <path
          className={styles.paper}
          d="M80 220 C 78 200, 88 186, 102 178 C 110 174, 116 182, 109 187 C 100 192, 94 202, 94 218 Z"
          strokeWidth="2.2"
        />
        <path d="M103 179.5 c 5 -1 7 3 4 6" strokeWidth="1" />
        <path
          d="M100 206 C 106 214, 106 222, 110 230 M108 200 C 114 208, 116 218, 118 228"
          strokeWidth="0.8"
        />
        {/* sleeve cuff, hatched like an engraving */}
        <g transform="translate(0 -8)">
          <path
            className={styles.paper}
            d="M72 230 L130 224 L134 258 L76 264 Z"
            strokeWidth="2.4"
          />
          <path d="M72 236 L131 230" strokeWidth="1.4" />
          <path
            d="M82 238 L84 262 M88 237 L90 262 M94 236 L96 261 M100 236 L102 260 M106 235 L108 260 M112 234 L114 259 M118 233 L120 258 M124 232 L126 258"
            strokeWidth="0.9"
          />
        </g>
      </Wobble>
    </g>
  )
}
