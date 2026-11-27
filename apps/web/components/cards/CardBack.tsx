"use client"

import { useTranslations } from "next-intl"
import { useId } from "react"
import { CardDefs, CardIdProvider, Wobble } from "./art/kit"
import styles from "./PlayingCard.module.css"

type Props = {
  size?: "sm" | "md" | "lg"
  /** Cards in the pile: shown in a badge, and as edges behind past one. */
  count?: number
  /** Keeps the stack's edges but not the badge (the count is hidden). */
  hideCount?: boolean
}

const LATTICE_DOWN =
  "M14 40 L40 14 M14 70 L70 14 M14 100 L100 14 M14 130 L130 14 M14 160 L160 14 M14 190 L186 18 M14 220 L186 48 M14 250 L186 78 M14 280 L186 108 M40 286 L186 140 M70 286 L186 170 M100 286 L186 200 M130 286 L186 230 M160 286 L186 260"
const LATTICE_UP =
  "M186 40 L160 14 M186 70 L130 14 M186 100 L100 14 M186 130 L70 14 M186 160 L40 14 M186 190 L14 18 M186 220 L14 48 M186 250 L14 78 M186 280 L14 108 M160 286 L14 140 M130 286 L14 170 M100 286 L14 200 M70 286 L14 230 M40 286 L14 260"

/** A face-down card: hatched lattice and a red BOOM medallion. */
export function CardBack({ size = "md", count, hideCount = false }: Props) {
  const t = useTranslations()
  const id = useId()
  return (
    <div
      className={`${styles.card} ${styles.back}`}
      data-size={size}
      data-stack={(count ?? 0) > 1 || undefined}
    >
      <svg
        className={styles.svg}
        viewBox="0 0 200 300"
        role="img"
        aria-label={t("cards.back")}
      >
        <CardDefs id={id} />
        <rect
          className={styles.face}
          x="4"
          y="4"
          width="192"
          height="292"
          rx="14"
        />
        <CardIdProvider value={id}>
          <Wobble>
            <rect
              x="14"
              y="14"
              width="172"
              height="272"
              rx="8"
              strokeWidth="1.4"
            />
            <g strokeWidth="0.8">
              <path d={LATTICE_DOWN} />
              <path d={LATTICE_UP} />
            </g>
            <circle
              className={styles.paper}
              cx="100"
              cy="150"
              r="52"
              strokeWidth="2.6"
            />
            <circle cx="100" cy="150" r="45" strokeWidth="1" />
          </Wobble>
          <Wobble className={styles.accentStroke}>
            <path
              d="M100 112 V120 M100 180 V188 M76 128 l5 4 M124 128 l-5 4 M76 172 l5 -4 M124 172 l-5 -4"
              strokeWidth="1.6"
            />
          </Wobble>
        </CardIdProvider>
        <text
          className={`${styles.accent} ${styles.lettering}`}
          x="100"
          y="160"
          textAnchor="middle"
          fontSize="30"
        >
          BOOM
        </text>
      </svg>
      {count !== undefined && !hideCount && (
        <span className={styles.count}>{count}</span>
      )}
    </div>
  )
}
