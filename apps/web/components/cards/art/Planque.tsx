import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A barrel, its lid lifted on a pair of eyes: the irises in colour. */
export function Planque() {
  return (
    <Wobble>
      <g className={styles.hatch}>
        <path d="M44 250 H156" />
        <path d="M56 255 H144" />
        <path d="M70 260 H130" />
      </g>
      {/* body, staves and hoops */}
      <path
        className={styles.paper}
        d="M60 122 C 46 160, 46 202, 60 240 Q 100 254 140 240 C 154 202, 154 160, 140 122 Z"
        strokeWidth="2.6"
      />
      <path
        d="M78 128 C 70 166, 70 200, 78 246 M100 130 V250 M122 128 C 130 166, 130 200, 122 246"
        strokeWidth="1.1"
      />
      <path
        d="M53 156 Q 100 170 147 156 M52 162 Q 100 176 148 162"
        strokeWidth="2"
      />
      <path
        d="M52 206 Q 100 220 148 206 M53 212 Q 100 226 147 212"
        strokeWidth="2"
      />
      <path
        d="M134 132 C 140 160, 140 196, 134 236 M139 138 C 144 166, 144 192, 139 230 M144 146 C 147 170, 147 186, 144 222"
        strokeWidth="0.8"
      />
      {/* the dark gap under the lid, two eyes peering out of it */}
      <path
        className={styles.ink}
        d="M62 121 C 60 110, 62 98, 66 90 C 90 88, 124 100, 140 118 Z"
      />
      <ellipse
        className={styles.paper}
        cx="100"
        cy="122"
        rx="40"
        ry="9"
        strokeWidth="2.4"
      />
      <ellipse className={styles.ink} cx="100" cy="122" rx="34" ry="6" />
      <ellipse
        className={styles.paper}
        cx="72"
        cy="107"
        rx="7"
        ry="4.4"
        strokeWidth="1.2"
      />
      <ellipse
        className={styles.paper}
        cx="88"
        cy="107"
        rx="7"
        ry="4.4"
        strokeWidth="1.2"
      />
      <circle
        className={styles.accent}
        cx="74.6"
        cy="107.5"
        r="2.8"
        strokeWidth="0.8"
      />
      <circle
        className={styles.accent}
        cx="90.6"
        cy="107.5"
        r="2.8"
        strokeWidth="0.8"
      />
      <circle className={styles.ink} cx="75" cy="107.5" r="1.2" />
      <circle className={styles.ink} cx="91" cy="107.5" r="1.2" />
      {/* the lid, lifted from the left, hinged on the right */}
      <g transform="rotate(20 142 116)">
        <path
          className={styles.paper}
          d="M56 104 A 44 9 0 0 0 144 104 V 110 A 44 9 0 0 1 56 110 Z"
          strokeWidth="2.2"
        />
        <ellipse
          className={styles.paper}
          cx="100"
          cy="104"
          rx="44"
          ry="9"
          strokeWidth="2.4"
        />
        <path d="M72 101 H128 M80 106 H120" strokeWidth="0.9" />
      </g>
    </Wobble>
  )
}
