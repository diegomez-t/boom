"use client"

import { useEffect, useRef } from "react"
import styles from "./Toast.module.css"

type Props = {
  /** Message to show; null hides the toast. */
  message: string | null
  onDismiss: () => void
  /** Auto-dismiss delay in ms. */
  duration?: number
}

export function Toast({ message, onDismiss, duration = 4000 }: Props) {
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss

  useEffect(() => {
    if (message === null) return
    const timer = setTimeout(() => dismiss.current(), duration)
    return () => clearTimeout(timer)
  }, [message, duration])

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {message !== null && <div className={styles.toast}>{message}</div>}
    </div>
  )
}
