import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** One turn per row: the spring sags a little to the right as it goes down. */
const COILS = Array.from({ length: 8 }, (_, i) => ({
  x: 92 + i * 2.4 + (i > 4 ? (i - 4) * 2 : 0),
  y: 112 + i * 15,
}))

/** An old coil spring, bent and rusty. Ink only. */
export function VieuxRessort() {
  const last = COILS[COILS.length - 1]
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M48 246 H156" />
          <path d="M60 251 H144" />
        </g>
        {/* back halves of the turns, thin */}
        {COILS.slice(0, -1).map(({ x, y }, i) => (
          <path
            key={y}
            d={`M${x + 30} ${y + 7} Q ${x + 2} ${y + 1} ${COILS[i + 1].x - 30} ${y + 15}`}
            strokeWidth="1.2"
          />
        ))}
        {/* front halves, thick, shaded on the right */}
        {COILS.map(({ x, y }) => (
          <g key={y}>
            <path
              d={`M${x - 30} ${y} Q ${x} ${y + 17} ${x + 30} ${y + 7}`}
              strokeWidth="2.8"
            />
            <path
              d={`M${x + 14} ${y + 9} l2 3 M${x + 20} ${y + 7} l2 3 M${x + 25} ${y + 5} l1 3`}
              strokeWidth="0.8"
            />
          </g>
        ))}
        {/* the broken tail on top, the flat seat at the bottom */}
        <path
          d="M62 112 C 54 104, 60 92, 74 92 C 88 92, 96 86, 98 78"
          strokeWidth="2.6"
        />
        <path
          d={`M${last.x + 30} ${last.y + 7} Q ${last.x} ${last.y + 24} ${last.x - 30} ${last.y + 14}`}
          strokeWidth="1.4"
        />
      </Wobble>
      <g className={styles.ink}>
        <circle cx="74" cy="132" r="1.4" />
        <circle cx="118" cy="150" r="1.1" />
        <circle cx="88" cy="176" r="1.3" />
        <circle cx="126" cy="196" r="1" />
        <circle cx="96" cy="222" r="1.4" />
        <circle cx="84" cy="94" r="1" />
      </g>
    </g>
  )
}
