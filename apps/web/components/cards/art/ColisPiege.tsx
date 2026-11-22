import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A parcel tied with string, a lit fuse poking out: the spark in colour. */
export function ColisPiege() {
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M40 244 H164" />
          <path d="M52 249 H152" />
          <path d="M66 254 H138" />
        </g>
        {/* the box: top, right side in shade, front */}
        <path
          className={styles.paper}
          d="M52 150 L78 128 H158 L132 150 Z"
          strokeWidth="2.4"
        />
        <path
          className={styles.paper}
          d="M132 150 L158 128 V214 L132 236 Z"
          strokeWidth="2.4"
        />
        <path
          d="M138 145 V231 M143 141 V227 M148 137 V222 M153 133 V218"
          strokeWidth="0.9"
        />
        <path
          className={styles.paper}
          d="M52 150 H132 V236 H52 Z"
          strokeWidth="2.6"
        />
        {/* the string around it */}
        <path d="M92 150 V236 M52 193 H132 M132 193 L158 171" strokeWidth="2" />
        <path d="M92 150 L118 128 M65 139 H145" strokeWidth="1.8" />
        {/* the bow on top */}
        <path
          className={styles.paper}
          d="M105 139 C 90 122, 78 136, 105 139 C 126 122, 134 138, 105 139"
          strokeWidth="1.8"
        />
        <path
          d="M105 139 C 100 146, 94 150, 88 160 M105 139 C 110 148, 116 152, 120 162"
          strokeWidth="1.4"
        />
        {/* the address label */}
        <path
          className={styles.paper}
          d="M60 204 H84 V226 H60 Z"
          strokeWidth="1.4"
        />
        <path d="M64 210 H80 M64 215 H78 M64 220 H74" strokeWidth="0.8" />
        {/* the fuse */}
        <path
          d="M128 133 C 134 118, 122 108, 132 96 C 138 88, 134 80, 140 74"
          strokeWidth="2.2"
        />
        <path d="M130 124 l3 -1 M128 110 l3 -2 M135 92 l3 0" strokeWidth="1" />
      </Wobble>
      <Wobble className={styles.accentStroke}>
        <g strokeWidth="2">
          <path d="M141 72 L141 54 M141 72 L156 60 M141 72 L162 74 M141 72 L126 60" />
          <path
            d="M141 72 L150 56 M141 72 L130 54 M141 72 L158 86"
            strokeWidth="1.1"
          />
        </g>
      </Wobble>
      <g className={styles.accent}>
        <circle cx="166" cy="56" r="1.8" />
        <circle cx="122" cy="50" r="1.4" />
      </g>
    </g>
  )
}
