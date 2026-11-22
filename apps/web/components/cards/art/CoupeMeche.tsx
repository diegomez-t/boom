import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** Scissors cutting a fuse: the rings in the family colour. */
export function CoupeMeche() {
  return (
    <Wobble>
      <path d="M24 96 C 44 86, 62 106, 88 96" strokeWidth="2.2" />
      <path d="M112 96 C 136 86, 156 106, 176 94" strokeWidth="2.2" />
      <path
        d="M34 92 l2 4 M50 94 l2 4 M66 98 l2 4 M124 92 l2 4 M140 96 l2 4 M158 98 l2 4"
        strokeWidth="1"
      />
      <path
        className={styles.paper}
        d="M100 168 L74 74 Q72 66 80 70 L108 160 Z"
        strokeWidth="2.4"
      />
      <path
        className={styles.paper}
        d="M100 168 L126 74 Q128 66 120 70 L92 160 Z"
        strokeWidth="2.4"
      />
      <path d="M78 80 L100 156 M122 80 L100 156" strokeWidth="1" />
      <path d="M96 170 L80 200 M104 170 L120 200" strokeWidth="2.4" />
      <ellipse
        className={styles.accent}
        cx="74"
        cy="216"
        rx="17"
        ry="20"
        strokeWidth="2.6"
      />
      <ellipse
        className={styles.accent}
        cx="126"
        cy="216"
        rx="17"
        ry="20"
        strokeWidth="2.6"
      />
      <ellipse
        className={styles.paper}
        cx="74"
        cy="216"
        rx="9"
        ry="12"
        strokeWidth="1.4"
      />
      <ellipse
        className={styles.paper}
        cx="126"
        cy="216"
        rx="9"
        ry="12"
        strokeWidth="1.4"
      />
      <circle
        className={styles.paper}
        cx="100"
        cy="166"
        r="4"
        strokeWidth="2"
      />
      <g className={styles.hatch}>
        <path d="M58 248 H142" />
        <path d="M68 253 H132" />
      </g>
    </Wobble>
  )
}
