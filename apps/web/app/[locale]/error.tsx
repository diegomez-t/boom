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

type Props = {
  /** What was thrown: never shown, it may say too much. */
  error: unknown
  retry: () => void
}

/** A page that threw: in the ink look, try again or go home. */
export default function ErrorPage({ error, retry }: Props) {
  const t = useTranslations("crash")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => setProfile(loadProfile()), [])
  // For whoever opens the console: the page itself says nothing of it.
  useEffect(() => console.error(error), [error])

  return (
    <AppShell profile={profile}>
      <InkPanel level="raised" className={styles.card}>
        <h1 className={styles.title}>{t("title")}</h1>
        <p className={styles.text}>{t("text")}</p>
        <div className={styles.actions}>
          <InkButton variant="primary" onClick={() => retry()}>
            {t("retry")}
          </InkButton>
          <InkButton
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
