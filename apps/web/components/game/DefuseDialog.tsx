"use client"

import { useTranslations } from "next-intl"
import { useId, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { InkDialog } from "@/components/ink/InkDialog"
import { Countdown } from "./Countdown"
import styles from "./DefuseDialog.module.css"

type Props = {
  /** Cards in the Réserve, the held Méga-Pétard aside. */
  reserveCount: number
  endsAt: number
  /** The time given to choose (the turn's duration): a full ring. */
  totalMs: number
  offset: number
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  /** 0 = on top, reserveCount = at the bottom. */
  onPlace: (position: number) => void
  /** A refusal of my last action, shown in the dialog. */
  error?: string | null
}

/** I cut the fuse: I choose where the Méga-Pétard goes back in the Réserve. */
export function DefuseDialog({
  reserveCount,
  endsAt,
  totalMs,
  offset,
  busy = false,
  error = null,
  onPlace,
}: Props) {
  const t = useTranslations("game.defuse")
  const sliderId = useId()
  const middle = Math.floor(reserveCount / 2)
  const [position, setPosition] = useState(middle)
  const shortcuts = [
    { label: t("top"), at: 0 },
    { label: t("middle"), at: middle },
    { label: t("bottom"), at: reserveCount },
  ]
  // Shortcuts may coincide (a small Réserve): only the first one is pressed.
  const pressed = shortcuts.findIndex(({ at }) => at === position)
  const where =
    position === 0
      ? t("atTop")
      : position === reserveCount
        ? t("atBottom")
        : t("under", { count: position })

  return (
    <InkDialog
      open
      onClose={() => {}}
      title={t("title")}
      dismissible={false}
      error={error}
    >
      <div className={styles.head}>
        <label htmlFor={sliderId} className={styles.label}>
          {t("position")}
        </label>
        <span className={styles.ring}>
          <Countdown endsAt={endsAt} offset={offset} totalMs={totalMs} />
        </span>
      </div>
      <input
        id={sliderId}
        className={styles.slider}
        type="range"
        min={0}
        max={reserveCount}
        step={1}
        value={position}
        aria-valuetext={where}
        onChange={(event) => setPosition(Number(event.target.value))}
      />
      <div className={styles.ends} aria-hidden="true">
        <span>{t("top")}</span>
        <span>{t("bottom")}</span>
      </div>
      <p className={styles.where} aria-live="polite">
        {where}
      </p>
      <div className={styles.shortcuts}>
        {shortcuts.map(({ label, at }, index) => (
          <InkButton
            key={label}
            variant="ghost"
            aria-pressed={index === pressed}
            onClick={() => setPosition(at)}
          >
            {label}
          </InkButton>
        ))}
      </div>
      <div className={styles.actions}>
        <InkButton
          variant="primary"
          disabled={busy}
          onClick={() => onPlace(position)}
        >
          {t("place")}
        </InkButton>
      </div>
    </InkDialog>
  )
}
