"use client"

import { User } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { Avatar } from "@/components/avatar/Avatar"
import { LocaleSwitch } from "@/components/settings/LocaleSwitch"
import { ThemeSwitch } from "@/components/settings/ThemeSwitch"
import { Footer } from "@/components/site/Footer"
import { Link } from "@/i18n/navigation"
import styles from "./AppShell.module.css"

type Props = {
  profile: { name: string; avatar: string } | null
  /** Makes the profile chip a button; omitted where the name is locked in. */
  onEditProfile?: () => void
  children: ReactNode
}

/**
 * Every page outside the game table: the same top bar (profile on the left,
 * theme and language on the right) above the page content, and the footer.
 */
export function AppShell({ profile, onEditProfile, children }: Props) {
  const t = useTranslations("profile")
  const tApp = useTranslations("app")
  const logo = tApp("name")

  const chip = profile ? (
    <>
      <Avatar id={profile.avatar} name={profile.name} size="md" decorative />
      <span className={styles.name}>{profile.name}</span>
    </>
  ) : (
    <>
      <User size={20} color="currentColor" />
      <span className={styles.name}>{t("setup")}</span>
    </>
  )

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.start}>
          {/* Back to the home page from anywhere outside the game table. */}
          <Link href="/" className={styles.logo} aria-label={tApp("home")}>
            {logo.slice(0, 1)}
            <span className={styles.accent}>{logo.slice(1, -1)}</span>
            {logo.slice(-1)}
          </Link>
          {onEditProfile ? (
            <button
              type="button"
              className={styles.profile}
              onClick={onEditProfile}
            >
              {chip}
            </button>
          ) : (
            <span className={styles.profile}>{chip}</span>
          )}
        </div>
        <div className={styles.switches}>
          <ThemeSwitch />
          <LocaleSwitch />
        </div>
      </header>
      <main className={styles.main}>{children}</main>
      <Footer />
    </div>
  )
}
