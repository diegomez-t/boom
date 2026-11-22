"use client"

import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import styles from "./Footer.module.css"

const PLAY = [
  { href: "/", key: "home" },
  { href: "/solo", key: "solo" },
  { href: "/lobby", key: "lobby" },
] as const

/** Site footer: links to the pages that exist, then the copyright. */
export function Footer() {
  const t = useTranslations("site.footer")
  const tApp = useTranslations("app")

  return (
    <footer className={styles.footer}>
      <nav aria-label={t("play")} className={styles.nav}>
        {PLAY.map(({ href, key }) => (
          <Link key={href} className={styles.link} href={href}>
            {t(key)}
          </Link>
        ))}
      </nav>
      <p className={styles.copyright}>
        {t("copyright", { year: 2026, site: tApp("name") })}
      </p>
    </footer>
  )
}
