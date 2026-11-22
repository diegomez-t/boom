import styles from "../PlayingCard.module.css"
import { useArtId, Wobble } from "./kit"

/** A stick of dynamite, lit: the fuse burns in the family colour. */
export function MegaPetard() {
  const body = useArtId("petard-body")
  return (
    <g>
      <clipPath id={body}>
        <rect x="70" y="112" width="60" height="122" />
      </clipPath>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M52 242 H150" />
          <path d="M60 247 H142" />
          <path d="M70 252 H130" />
        </g>
        <path
          className={styles.paper}
          d="M70 112 V232 Q100 242 130 232 V112"
          strokeWidth="2.6"
        />
        <ellipse
          className={styles.paper}
          cx="100"
          cy="112"
          rx="30"
          ry="8"
          strokeWidth="2.6"
        />
        <ellipse cx="100" cy="112" rx="18" ry="4.5" strokeWidth="1.2" />
        <g clipPath={`url(#${body})`} strokeWidth="1.1">
          <path d="M110 118 V240 M114 117 V240 M117.5 116 V240 M121 115 V240 M124 114 V240 M127 113 V240" />
          <path d="M73 120 V236" strokeWidth="0.8" />
        </g>
        <path d="M70 140 Q100 149 130 140" strokeWidth="2" />
        <path d="M70 146 Q100 155 130 146" strokeWidth="1" />
        <path d="M70 204 Q100 213 130 204" strokeWidth="2" />
        <path d="M70 210 Q100 219 130 210" strokeWidth="1" />
        <path
          className={styles.paper}
          d="M84 162 L116 162 L116 192 L84 192 Z"
          strokeWidth="1.2"
        />
        <path
          d="M100 108 C 98 92, 118 84, 112 68 C 108 58, 116 52, 120 48"
          strokeWidth="2.2"
        />
        <path d="M101 100 l3 -2 M108 86 l3 -1 M112 74 l3 0" strokeWidth="1" />
      </Wobble>
      <text
        className={`${styles.accent} ${styles.lettering}`}
        x="100"
        y="183"
        textAnchor="middle"
        fontSize="13"
      >
        BOOM
      </text>
      <Wobble className={styles.accentStroke}>
        <g strokeWidth="2.2">
          <path d="M121 47 L121 26 M121 47 L139 34 M121 47 L145 50 M121 47 L137 63 M121 47 L104 33" />
          <path
            d="M121 47 L130 30 M121 47 L142 42 M121 47 L109 25"
            strokeWidth="1.2"
          />
        </g>
      </Wobble>
      <g className={styles.accent}>
        <circle cx="148" cy="28" r="2" />
        <circle cx="100" cy="22" r="1.6" />
        <circle cx="152" cy="62" r="1.8" />
      </g>
    </g>
  )
}
