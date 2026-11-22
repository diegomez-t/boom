"use client"

import { CARD_FAMILY, type CardKind } from "@boom/engine"
import { useTranslations } from "next-intl"
import { CardArt } from "@/components/cards/CardArt"
import { InkDialog } from "@/components/ink/InkDialog"
import { cardNameKey } from "@/lib/cards"
import styles from "./NamePicker.module.css"

type Props = {
  onPick: (kind: CardKind) => void
  onCancel: () => void
}

/** Every kind a Brelan may ask for: all but the Méga-Pétard (16). */
const NAMEABLE = (Object.keys(CARD_FAMILY) as CardKind[]).filter(
  (kind) => kind !== "mega-petard",
)

/** Chooses the card a Brelan asks for, each with its drawing, small. */
export function NamePicker({ onPick, onCancel }: Props) {
  const t = useTranslations()
  return (
    <InkDialog
      open
      onClose={onCancel}
      title={t("game.pick.name")}
      closeLabel={t("game.pick.cancel")}
    >
      <ul className={styles.kinds} data-choices>
        {NAMEABLE.map((kind) => (
          <li key={kind}>
            <button
              type="button"
              className={styles.kind}
              onClick={() => onPick(kind)}
            >
              <span className={styles.drawing}>
                <CardArt kind={kind} />
              </span>
              {t(cardNameKey(kind))}
            </button>
          </li>
        ))}
      </ul>
    </InkDialog>
  )
}
