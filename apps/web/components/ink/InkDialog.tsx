"use client"

import { Cross } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import {
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react"
import styles from "./InkDialog.module.css"

type Props = {
  open: boolean
  /** Called once whenever the dialog closes (button, backdrop or Escape). */
  onClose: () => void
  title: string
  /** Defaults to the generic `ink.close` message. */
  closeLabel?: string
  /**
   * False for a choice that must be made: no close button, and Escape or a
   * click on the backdrop leave it open. Defaults to true.
   */
  dismissible?: boolean
  /** A refusal to show (and announce) inside the dialog: a toast would sit behind it. */
  error?: string | null
  children: ReactNode
}

export function InkDialog({
  open,
  onClose,
  title,
  closeLabel,
  dismissible = true,
  error = null,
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

  // Set when the cleanup below closes the dialog: the "close" event that
  // follows is not the player's doing.
  const closedByCleanup = useRef(false)

  // Unmounted while open (a choice made or timed out): close it while it is
  // still in the document, so the browser gives focus back where it was.
  // React's development StrictMode also runs this cleanup once right after
  // mounting, then shows the dialog again: its late event must not cancel.
  useLayoutEffect(() => {
    const dialog = ref.current
    return () => {
      if (!dialog?.open) return
      closedByCleanup.current = true
      dialog.close()
    }
  }, [])

  // The native "close" event is the single source of onClose. When the parent
  // closes via `open`, dialog.close() fires it too, so ignore that echo.
  const handleClose = () => {
    if (closedByCleanup.current) {
      closedByCleanup.current = false
      return
    }
    if (!open) return
    // A browser may still close it (e.g. Escape twice): show it again.
    if (!dismissible) ref.current?.showModal()
    else onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.dialog}
      onClose={handleClose}
      onCancel={(event) => {
        if (!dismissible) event.preventDefault()
      }}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) {
          ref.current?.close()
        }
      }}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {dismissible && (
            <button
              type="button"
              className={styles.close}
              aria-label={closeLabel ?? t("close")}
              onClick={() => ref.current?.close()}
            >
              <Cross size={20} color="currentColor" />
            </button>
          )}
        </header>
        {children}
        {error !== null && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  )
}
