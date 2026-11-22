"use client"

import { Check, Link } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { Toast } from "@/components/ink/Toast"
import styles from "./ShareLink.module.css"

const COPIED_MS = 2000

/** The game code and a button copying the page URL to the clipboard. */
export function ShareLink({ code }: { code: string }) {
  const t = useTranslations("online.share")
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The button says "copied" for a moment, then offers to copy again.
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      setError(t("failed"))
    }
  }

  return (
    <div className={styles.share}>
      <span className={styles.label}>{t("code")}</span>
      <span className={styles.code}>{code}</span>
      <InkButton
        className={styles.copy}
        data-copied={copied || undefined}
        icon={
          copied ? (
            <Check size={20} color="currentColor" />
          ) : (
            <Link size={20} color="currentColor" />
          )
        }
        onClick={copy}
      >
        {/* Visually hidden on phones, where the button is icon-only. */}
        <span className={styles.copyText} aria-live="polite">
          {copied ? t("copied") : t("copy")}
        </span>
      </InkButton>
      <Toast message={error} onDismiss={() => setError(null)} />
    </div>
  )
}
