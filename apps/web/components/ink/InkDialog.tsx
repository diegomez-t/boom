"use client"

import { Cross } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { type ReactNode, useEffect, useId, useRef } from "react"
import styles from "./InkDialog.module.css"

type Props = {
  open: boolean
  /** Called once whenever the dialog closes (button, backdrop or Escape). */
  onClose: () => void
  title: string
  /** Defaults to the generic `ink.close` message. */
  closeLabel?: string
  children: ReactNode
}

export function InkDialog({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: Props) {
  const t = useTranslations("ink")
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // The native "close" event is the single source of onClose. When the parent
  // closes via `open`, dialog.close() fires it too, so ignore that echo.
  const handleClose = () => {
    if (open) onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.dialog}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close()
      }}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label={closeLabel ?? t("close")}
            onClick={() => ref.current?.close()}
          >
            <Cross size={20} color="currentColor" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
