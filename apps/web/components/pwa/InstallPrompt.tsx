"use client"

import { Cross, Plus } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import {
  dismissInstall,
  type InstallPromptEvent,
  installDismissed,
  isStandalone,
  shouldShowIosHint,
} from "@/lib/pwa"
import styles from "./InstallPrompt.module.css"

/** The iOS "Share" glyph: a box with an arrow coming out of it. */
function ShareIcon() {
  return (
    <svg
      className={styles.shareIcon}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 10H6v11h12V10h-2" />
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
    </svg>
  )
}

/**
 * Offers to install Boom as an app: a button where the browser allows it
 * (Android, Chrome, Edge), the Share → Add to Home Screen steps on iPhone and
 * iPad. Hidden once installed or closed.
 */
export function InstallPrompt() {
  const t = useTranslations("install")
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)

  // Decided after mount: the server can't know the device.
  useEffect(() => {
    if (isStandalone(window) || installDismissed()) return
    setIos(shouldShowIosHint(window))
    const offer = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPromptEvent)
    }
    const installed = () => setPrompt(null)
    window.addEventListener("beforeinstallprompt", offer)
    window.addEventListener("appinstalled", installed)
    return () => {
      window.removeEventListener("beforeinstallprompt", offer)
      window.removeEventListener("appinstalled", installed)
    }
  }, [])

  const close = () => {
    dismissInstall()
    setPrompt(null)
    setIos(false)
  }

  const closeButton = (
    <button
      type="button"
      className={styles.close}
      onClick={close}
      aria-label={t("close")}
      title={t("close")}
    >
      <Cross size={18} color="currentColor" />
    </button>
  )

  if (prompt) {
    // The offer works once: hide it whatever the answer, even when the
    // browser refuses to show its dialog.
    const install = async () => {
      try {
        await prompt.prompt()
        await prompt.userChoice
      } catch {
        // Refused or already used: nothing to tell the player.
      } finally {
        setPrompt(null)
      }
    }
    return (
      <div className={styles.bar}>
        <InkButton
          variant="secondary"
          className={styles.install}
          icon={<Plus size={20} color="currentColor" />}
          onClick={install}
        >
          {t("button")}
        </InkButton>
        {closeButton}
      </div>
    )
  }

  if (!ios) return null
  return (
    <aside className={styles.hint} aria-labelledby="install-title">
      {closeButton}
      <p id="install-title" className={styles.title}>
        {t("iosTitle")}
      </p>
      <p className={styles.text}>
        {t("iosText")} {t("shareStep")} <ShareIcon /> {t("homeStep")}
      </p>
      <p className={styles.note}>{t("moreMenu")}</p>
    </aside>
  )
}
