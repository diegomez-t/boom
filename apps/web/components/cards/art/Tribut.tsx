import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A hand holding out a purse, coins on the ground: the coins in colour. */
export function Tribut() {
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M38 242 H162" />
          <path d="M50 247 H150" />
        </g>
        {/* the arm: hatched sleeve, cuff, bare wrist */}
        <path
          className={styles.paper}
          d="M146.9 86.9 L135.2 74.5 L100.9 106.8 L112.5 119.2 Z"
          strokeWidth="2.2"
        />
        <path
          className={styles.paper}
          d="M186.9 55.5 L169.1 36.5 L136.1 67.5 L153.9 86.5 Z"
          strokeWidth="2.2"
        />
        <path
          d="M169.2 41.9 L142.8 66.7 M172.3 45.2 L145.9 70 M175.4 48.5 L149 73.3 M178.4 51.8 L152 76.6 M181.5 55 L155.1 79.8"
          strokeWidth="0.8"
        />
        <path
          className={styles.paper}
          d="M157.6 85.1 L137.7 64 L131.1 70.2 L151 91.3 Z"
          strokeWidth="2"
        />
        <path d="M154.3 88.2 L134.4 67.1" strokeWidth="0.8" />
        {/* the purse, gathered under the fist */}
        <path
          className={styles.paper}
          d="M80 148 C 48 168, 46 228, 100 234 C 154 228, 152 168, 120 148 Z"
          strokeWidth="2.6"
        />
        <path
          d="M64 182 C 60 200, 64 216, 76 226 M70 172 C 66 190, 68 208, 80 222 M60 196 C 60 208, 64 218, 70 224"
          strokeWidth="0.9"
        />
        <path
          d="M92 150 C 88 170, 90 196, 98 220 M110 150 C 116 170, 118 196, 114 222"
          strokeWidth="1"
        />
        <path
          className={styles.paper}
          d="M84 148 C 76 132, 90 126, 94 136 C 96 124, 106 124, 106 136 C 112 126, 124 132, 116 148 Z"
          strokeWidth="2"
        />
        <path d="M80 148 Q 100 156 120 148" strokeWidth="2.4" />
        <path
          d="M118 150 C 126 158, 124 168, 132 174 M114 152 C 118 162, 114 170, 120 178"
          strokeWidth="1.4"
        />
        {/* the fist holding it out, fingers curled */}
        <path
          className={styles.paper}
          d="M84 112 C 82 98, 92 92, 104 94 L 116 97 C 125 100, 125 115, 116 119 L 94 124 C 88 124, 84 120, 84 112 Z"
          strokeWidth="2.4"
        />
        <path
          d="M95 95 C 93 104, 94 114, 96 123 M104 95 C 102 104, 103 113, 105 121 M112 97 C 110 105, 111 113, 112 119"
          strokeWidth="1.1"
        />
        <path d="M84 106 C 92 101, 104 102, 110 108" strokeWidth="1.6" />
        <path d="M116 100 C 120 104, 120 112, 117 116" strokeWidth="0.8" />
        <path d="M94 124 L 96 132 M106 122 L 104 130" strokeWidth="1.2" />
      </Wobble>
      <Wobble>
        <ellipse
          className={styles.accent}
          cx="144"
          cy="236"
          rx="13"
          ry="4.5"
          strokeWidth="1.8"
        />
        <ellipse
          className={styles.accent}
          cx="160"
          cy="222"
          rx="5"
          ry="12"
          strokeWidth="1.8"
        />
        <path d="M158 214 V230" strokeWidth="0.9" />
        <ellipse
          className={styles.accent}
          cx="46"
          cy="234"
          rx="11"
          ry="4"
          strokeWidth="1.8"
        />
      </Wobble>
      <Wobble className={styles.accentStroke}>
        <path
          d="M164 200 l4 -6 M172 210 l7 -2 M150 202 l-2 -6"
          strokeWidth="1.4"
        />
      </Wobble>
    </g>
  )
}
