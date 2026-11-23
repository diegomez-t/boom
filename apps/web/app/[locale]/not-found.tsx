"use client"

import { Home } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { InkPanel } from "@/components/ink/InkPanel"
import { AppShell } from "@/components/layout/AppShell"
import { useRouter } from "@/i18n/navigation"
import { loadProfile, type Profile } from "@/lib/profile"
import styles from "./error.module.css"

/** An address nothing answers to: in the shell, with a way home. */
export default function NotFound() {
  const t = useTranslations("notFound")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => setProfile(loadProfile()), [])

  return (
    <AppShell profile={profile}>
      <InkPanel level="raised" className={styles.card}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.text}>{t("text")}</p>
        <div className={styles.actions}>
          <InkButton
            variant="primary"
            icon={<Home size={20} color="currentColor" />}
            onClick={() => router.push("/")}
          >
            {t("home")}
          </InkButton>
        </div>
      </InkPanel>
    </AppShell>
  )
}
