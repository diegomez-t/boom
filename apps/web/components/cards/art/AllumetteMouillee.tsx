import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

const DROPS = [
  { x: 68, y: 104, r: 1.3 },
  { x: 106, y: 72, r: 1.5 },
  { x: 156, y: 92, r: 1.15 },
  { x: 162, y: 164, r: 0.85 },
]

const drop = (x: number, y: number) =>
  `M${x} ${y - 11} C ${x + 6} ${y - 2}, ${x + 8} ${y + 6}, ${x} ${y + 8} C ${x - 8} ${y + 6}, ${x - 6} ${y - 2}, ${x} ${y - 11} Z`

/** A match lying in a puddle under falling drops. Ink only. */
export function AllumetteMouillee() {
  return (
    <Wobble>
      {/* the puddle */}
      <ellipse
        className={styles.paper}
        cx="96"
        cy="238"
        rx="58"
        ry="9"
        strokeWidth="1.8"
      />
      <ellipse cx="96" cy="238" rx="36" ry="5" strokeWidth="0.9" />
      <path d="M64 238 h6 M120 236 h10 M90 242 h14" strokeWidth="0.8" />
      <g className={styles.hatch}>
        <path d="M26 252 H174" />
        <path d="M40 257 H160" />
      </g>
      {/* the match, its dark head soaked */}
      <g transform="rotate(-50 100 180)">
        <rect
          className={styles.paper}
          x="40"
          y="175"
          width="104"
          height="12"
          rx="2"
          strokeWidth="2.2"
        />
        <path d="M46 178 H120 M54 182 H136" strokeWidth="0.7" />
        <ellipse className={styles.ink} cx="150" cy="181" rx="15" ry="11" />
        <path
          className={styles.paperStroke}
          d="M144 175 q 6 -2 10 1"
          strokeWidth="1.4"
        />
      </g>
      {/* falling drops */}
      {DROPS.map(({ x, y, r }) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) scale(${r}) translate(${-x} ${-y})`}
        >
          <path className={styles.paper} d={drop(x, y)} strokeWidth="1.8" />
          <path d={`M${x - 3} ${y + 1} q 0 3 3 4`} strokeWidth="1" />
        </g>
      ))}
      <path
        d="M80 140 l-2 6 M126 116 l-1 6 M144 124 l-2 5 M52 150 l-1 5"
        strokeWidth="1"
      />
    </Wobble>
  )
}
