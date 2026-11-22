import { useTranslations } from "next-intl"
import styles from "./ReconnectBanner.module.css"

/** Shown while the socket is down; the page blocks the game meanwhile. */
export function ReconnectBanner() {
  const t = useTranslations("online")
  return (
    <div className={styles.banner} role="status">
      <span className={styles.dot} aria-hidden="true" />
      {t("reconnecting")}
    </div>
  )
}
