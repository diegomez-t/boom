"use client"

import type { ErrorCode } from "@boom/protocol"
import { Home } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { InkPanel } from "@/components/ink/InkPanel"
import { AppShell } from "@/components/layout/AppShell"
import { useRouter } from "@/i18n/navigation"
import { loadProfile, type Profile } from "@/lib/profile"
import styles from "./GameNotFound.module.css"

type Props = { code: string; reason: ErrorCode | "lost" | "unknown" }

/** Why a game cannot be entered: unknown or expired code, full, started, lost. */
export function GameNotFound({ code, reason }: Props) {
  const t = useTranslations("online.notFound")
  const tErrors = useTranslations("errors")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => setProfile(loadProfile()), [])

  const missing = reason === "game-not-found" || reason === "lost"
  return (
    <AppShell profile={profile}>
      <InkPanel level="raised" className={styles.card}>
        <h1 className={styles.title}>
          {missing ? t("title") : tErrors(reason)}
        </h1>
        {missing && (
          <p className={styles.text}>
            {reason === "lost"
              ? t("lost", { code })
              : t("description", { code })}
          </p>
        )}
        <InkButton
          variant="primary"
          icon={<Home size={20} color="currentColor" />}
          onClick={() => router.push("/")}
        >
          {t("home")}
        </InkButton>
      </InkPanel>
    </AppShell>
  )
}
