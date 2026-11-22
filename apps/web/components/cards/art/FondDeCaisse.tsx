import styles from "../PlayingCard.module.css"
import { Wobble } from "./kit"

/** An open crate, an arm reaching to the bottom: the crate mark in colour. */
export function FondDeCaisse() {
  return (
    <g>
      <Wobble>
        <g className={styles.hatch}>
          <path d="M34 244 H170" />
          <path d="M46 249 H158" />
          <path d="M60 254 H144" />
        </g>
        {/* the dark inside of the crate */}
        <path
          className={styles.paper}
          d="M44 150 L68 132 H160 L136 150 Z"
          strokeWidth="2.2"
        />
        <path
          d="M63 136 H155 M57 140 H149 M52 144 H144 M47 148 H139"
          strokeWidth="1.1"
        />
        {/* the arm going in: hatched sleeve, cuff, bare forearm */}
        <path
          className={styles.paper}
          d="M142.3 105 L127.3 97.1 L90.9 166.8 L105.9 174.7 Z"
          strokeWidth="2.2"
        />
        <path d="M130 116 C 126 126, 122 134, 118 140" strokeWidth="0.8" />
        <path
          className={styles.paper}
          d="M185.5 32 L162.5 20 L127.5 87 L150.5 99 Z"
          strokeWidth="2.2"
        />
        <path
          d="M163.2 27.2 L135.2 80.8 M167.2 29.3 L139.2 82.9 M171.2 31.4 L143.2 85 M175.2 33.4 L147.2 87 M179.2 35.5 L151.2 89.1"
          strokeWidth="0.8"
        />
        <path
          className={styles.paper}
          d="M154.7 94.4 L128.9 80.9 L121.9 94.3 L147.7 107.8 Z"
          strokeWidth="2"
        />
        <path d="M151.2 101.1 L125.4 87.6" strokeWidth="0.8" />
        {/* front, side in shade, planks and nails */}
        <path
          className={styles.paper}
          d="M136 150 L160 132 V218 L136 236 Z"
          strokeWidth="2.4"
        />
        <path d="M136 179 L160 161 M136 208 L160 190" strokeWidth="1.6" />
        <path
          d="M142 147 V230 M147 143 V226 M152 139 V222 M156 136 V219"
          strokeWidth="0.8"
        />
        <path
          className={styles.paper}
          d="M44 150 H136 V236 H44 Z"
          strokeWidth="2.6"
        />
        <path
          d="M44 179 H136 M44 182 H136 M44 208 H136 M44 211 H136"
          strokeWidth="1.2"
        />
        <path
          d="M50 172 H76 M58 200 H92 M104 228 H128 M96 160 H124"
          strokeWidth="0.7"
        />
      </Wobble>
      <g className={styles.ink}>
        <circle cx="50" cy="156" r="1.6" />
        <circle cx="130" cy="156" r="1.6" />
        <circle cx="50" cy="230" r="1.6" />
        <circle cx="130" cy="230" r="1.6" />
      </g>
      <path
        className={styles.accent}
        d="M90 184 L102 195.5 L90 207 L78 195.5 Z"
      />
      <Wobble className={styles.accentStroke}>
        <path d="M96 66 V100 M84 76 V104 M108 80 V108" strokeWidth="1.6" />
        <path d="M90 104 L96 112 L102 104" strokeWidth="1.6" />
      </Wobble>
    </g>
  )
}
