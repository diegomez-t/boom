"use client"

import { CARD_FAMILY, type CardKind, type CardView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { useId } from "react"
import { cardNameKey } from "@/lib/cards"
import { CARD_ART } from "./art"
import { CardDefs, CardIdProvider } from "./art/kit"
import styles from "./PlayingCard.module.css"

type Props = {
  card: CardView
  selected?: boolean
  size?: "sm" | "md" | "lg"
  onClick?: () => void
  disabled?: boolean
}

/** Cards whose own colour also draws the inner frame. */
const TINTED: ReadonlySet<CardKind> = new Set([
  "longue-vue",
  "main-habile",
  "contrordre",
  "planque",
  "patate-chaude",
  "colis-piege",
  "tribut",
])

/** Long names shrink so they stay inside the frame (17 units at most). */
function nameSize(name: string): number {
  return Math.min(17, Math.floor(226 / name.length))
}

/** Double frame, a family diamond in two corners and a line under the name. */
function Frame() {
  return (
    <>
      <rect
        className={styles.face}
        x="4"
        y="4"
        width="192"
        height="292"
        rx="14"
      />
      <rect
        className={styles.rule}
        x="12"
        y="12"
        width="176"
        height="276"
        rx="9"
      />
      <path className={styles.pip} d="M28 22 L35 29 L28 36 L21 29 Z" />
      <path className={styles.pip} d="M172 264 L179 271 L172 278 L165 271 Z" />
      <path className={styles.accentStroke} d="M62 284 H138" strokeWidth="2" />
    </>
  )
}

/** A face-up card, drawn in ink with its family colour on a few details. */
export function PlayingCard({
  card,
  selected = false,
  size = "md",
  onClick,
  disabled = false,
}: Props) {
  const t = useTranslations()
  const id = useId()
  const name = t(cardNameKey(card.kind))
  const Art = CARD_ART[card.kind]

  const face = (
    <svg
      className={styles.svg}
      viewBox="0 0 200 300"
      {...(onClick
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": name })}
    >
      <CardDefs id={id} />
      <Frame />
      <CardIdProvider value={id}>
        <Art />
      </CardIdProvider>
      <text
        className={styles.name}
        x="100"
        y="276"
        textAnchor="middle"
        fontSize={nameSize(name)}
      >
        {name}
      </text>
    </svg>
  )

  const data = {
    className: styles.card,
    "data-family": CARD_FAMILY[card.kind],
    "data-kind": card.kind,
    "data-tinted": TINTED.has(card.kind) || undefined,
    "data-size": size,
    "data-selected": selected || undefined,
  }

  if (!onClick) return <div {...data}>{face}</div>
  return (
    <button
      {...data}
      type="button"
      aria-label={name}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {face}
    </button>
  )
}
