import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** A patched sack with odds and ends poking out: a joker. Ink only. */
export function FourreTout() {
  return (
    <Wobble>
      <g className={styles.hatch}>
        <path d="M38 248 H162" />
        <path d="M50 253 H150" />
      </g>
      {/* a bolt, a spool and a spring poking out of the opening */}
      <g transform="rotate(-26 76 110)">
        <path
          className={styles.paper}
          d="M70 116 V150 H84 V116 Z"
          strokeWidth="2"
        />
        <path
          d="M70 124 L84 120 M70 132 L84 128 M70 140 L84 136"
          strokeWidth="1"
        />
        <path
          className={styles.paper}
          d="M60 100 H94 L96 108 L94 116 H60 L58 108 Z"
          strokeWidth="2.2"
        />
        <path d="M72 100 V116 M82 100 V116" strokeWidth="1.2" />
      </g>
      <g transform="rotate(12 104 100)">
        <path
          className={styles.paper}
          d="M90 96 V140 H118 V96 Z"
          strokeWidth="2"
        />
        <path
          d="M90 104 Q 104 109 118 102 M90 111 Q 104 116 118 109 M90 118 Q 104 123 118 116 M90 125 Q 104 130 118 123"
          strokeWidth="0.8"
        />
        <ellipse
          className={styles.paper}
          cx="104"
          cy="94"
          rx="20"
          ry="5.5"
          strokeWidth="2.2"
        />
        <ellipse className={styles.ink} cx="104" cy="94" rx="4.5" ry="1.6" />
      </g>
      <g transform="rotate(18 134 110)">
        <path
          d="M148 92 Q 136 88 124 100 M148 102 Q 136 98 124 110 M148 112 Q 136 108 124 120"
          strokeWidth="1"
        />
        <path
          d="M124 90 Q 136 98 148 92 M124 100 Q 136 108 148 102 M124 110 Q 136 118 148 112 M124 120 Q 136 128 148 122"
          strokeWidth="2.2"
        />
      </g>
      {/* the gathered opening, its frill in front of the odds and ends */}
      <path
        className={styles.paper}
        d="M80 152 C 70 144, 58 136, 58 126 C 70 134, 80 130, 88 138 C 94 130, 106 130, 112 138 C 120 130, 130 134, 142 126 C 142 136, 130 144, 120 152 Z"
        strokeWidth="2.2"
      />
      <path
        d="M70 136 L80 146 M100 136 V148 M130 136 L120 146"
        strokeWidth="0.9"
      />
      {/* the round sack */}
      <path
        className={styles.paper}
        d="M80 152 C 40 168, 34 236, 100 242 C 166 236, 160 168, 120 152 Z"
        strokeWidth="2.6"
      />
      <path d="M78 150 Q 100 158 122 150" strokeWidth="2.6" />
      <path
        d="M120 152 C 128 160, 126 170, 134 176 M118 154 C 120 164, 116 172, 122 180"
        strokeWidth="1.4"
      />
      <path
        d="M86 158 C 76 176, 72 196, 74 214 M100 158 V176 M114 158 C 124 172, 128 186, 128 196"
        strokeWidth="1"
      />
      <path
        d="M52 192 C 50 208, 56 222, 68 232 M58 182 C 54 200, 58 218, 72 234 M64 176 C 60 194, 64 214, 78 238"
        strokeWidth="0.9"
      />
      {/* the patch and its stitches */}
      <g transform="rotate(8 112 206)">
        <path
          className={styles.paper}
          d="M98 192 H128 V220 H98 Z"
          strokeWidth="1.8"
        />
        <path
          d="M100 188 v7 M108 188 v7 M116 188 v7 M124 188 v7 M100 217 v7 M108 217 v7 M116 217 v7 M124 217 v7 M94 198 h7 M94 206 h7 M94 214 h7 M125 198 h7 M125 206 h7 M125 214 h7"
          strokeWidth="1"
        />
        <path d="M104 198 L122 214 M104 214 L122 198" strokeWidth="0.7" />
      </g>
    </Wobble>
  )
}
