"use client"

import { CARD_FAMILY, type CardKind } from "@boom/engine"
import { useId } from "react"
import { CARD_ART } from "./art"
import { CardDefs, CardIdProvider } from "./art/kit"
import styles from "./CardArt.module.css"

/** A card's drawing alone, without frame or name (e.g. in a picker). */
export function CardArt({ kind }: { kind: CardKind }) {
  const id = useId()
  const Art = CARD_ART[kind]
  return (
    <svg
      className={styles.art}
      data-family={CARD_FAMILY[kind]}
      data-kind={kind}
      viewBox="12 30 176 236"
      aria-hidden="true"
    >
      <CardDefs id={id} />
      <CardIdProvider value={id}>
        <Art />
      </CardIdProvider>
    </svg>
  )
}
