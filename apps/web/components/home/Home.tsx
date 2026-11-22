"use client"

import { joinSchema } from "@boom/protocol"
import { ArrowRight, Globe, Play, Plus } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import { InkField } from "@/components/ink/InkField"
import { InkPanel } from "@/components/ink/InkPanel"
import { Toast } from "@/components/ink/Toast"
import { AppShell } from "@/components/layout/AppShell"
import { ProfileDialog } from "@/components/profile/ProfileDialog"
import { InstallPrompt } from "@/components/pwa/InstallPrompt"
import { useRouter } from "@/i18n/navigation"
import { hasSoloSave } from "@/lib/connection/local"
import { createOnlineGame } from "@/lib/connection/online"
import { ConnectionError } from "@/lib/connection/types"
import { loadProfile, type Profile, saveProfile } from "@/lib/profile"
import { ensureSession } from "@/lib/socket"
import styles from "./Home.module.css"

/** `children`: content shown under the card (the indexable home text). */
export function Home({ children }: { children?: React.ReactNode }) {
  const t = useTranslations("home")
  const tSeo = useTranslations("seo.home")
  const tErrors = useTranslations("errors")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [soloSave, setSoloSave] = useState(false)
  const [gameCode, setGameCode] = useState<string | null>(null)
  const [code, setCode] = useState("")
  const [codeError, setCodeError] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const stored = loadProfile()
    setProfile(stored)
    setDialogOpen(stored === null)
    setSoloSave(hasSoloSave())
  }, [])

  // The server says which game the session still sits in (left by mistake,
  // say); no profile, no hello. A server that does not answer hides only that.
  useEffect(() => {
    if (!profile) return
    let cancelled = false
    ensureSession(profile).then(
      (session) => {
        if (!cancelled) setGameCode(session.gameCode)
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [profile])

  const save = (next: Profile) => {
    saveProfile(next)
    setProfile(next)
    setDialogOpen(false)
  }

  const create = async () => {
    if (!profile) return setDialogOpen(true)
    setCreating(true)
    try {
      const created = await createOnlineGame(profile, {
        visibility: "private",
      })
      router.push(`/game/${created}`)
    } catch (reason) {
      setError(
        tErrors(reason instanceof ConnectionError ? reason.code : "unknown"),
      )
      setCreating(false)
    }
  }

  const join = (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = joinSchema.safeParse({ code: code.trim() })
    if (!parsed.success) return setCodeError(true)
    router.push(`/game/${parsed.data.code}`)
  }

  const resumes = [
    gameCode && {
      key: "online",
      href: `/game/${gameCode}`,
      detail: t("resumeOnline", { code: gameCode }),
    },
    soloSave && { key: "solo", href: "/solo", detail: t("resumeSolo") },
  ].filter((resume) => !!resume)

  return (
    <AppShell profile={profile} onEditProfile={() => setDialogOpen(true)}>
      <InkPanel level="raised" className={styles.card}>
        {/* The name, then what the game is: one h1 for search engines. */}
        <h1 className={styles.title}>
          {t("title")} <span className={styles.subtitle}>{tSeo("h1Sub")}</span>
        </h1>
        <p className={styles.tagline}>{t("tagline")}</p>

        {resumes.length > 0 && (
          <div className={styles.resumes}>
            {resumes.map((resume) => (
              <InkButton
                key={resume.key}
                variant="primary"
                className={styles.resume}
                icon={<Play size={20} color="currentColor" />}
                onClick={() => router.push(resume.href)}
              >
                <span className={styles.resumeText}>
                  {t("resume")}
                  <span className={styles.resumeDetail}>{resume.detail}</span>
                </span>
              </InkButton>
            ))}
          </div>
        )}

        <div role="group" aria-label={t("actions")} className={styles.actions}>
          <InkButton
            variant={resumes.length > 0 ? "secondary" : "primary"}
            icon={<Play size={20} color="currentColor" />}
            onClick={() => router.push("/solo")}
          >
            {t("solo")}
          </InkButton>
          <InkButton
            disabled={creating}
            icon={<Plus size={20} color="currentColor" />}
            onClick={create}
          >
            {t("create")}
          </InkButton>
          <InkButton
            icon={<Globe size={20} color="currentColor" />}
            onClick={() => router.push("/lobby")}
          >
            {t("lobby")}
          </InkButton>
        </div>

        <form className={styles.join} onSubmit={join}>
          <InkField
            label={t("code")}
            placeholder={t("codePlaceholder")}
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={codeError}
            onChange={(event) => {
              setCode(event.target.value.toUpperCase())
              setCodeError(false)
            }}
          />
          <InkButton
            type="submit"
            className={styles.joinButton}
            icon={<ArrowRight size={20} color="currentColor" />}
          >
            {/* Visually hidden on phones, where the button is icon-only. */}
            <span className={styles.joinText}>{t("join")}</span>
          </InkButton>
          {codeError && (
            <p className={styles.error} role="alert">
              {t("codeInvalid")}
            </p>
          )}
        </form>
      </InkPanel>

      <InstallPrompt />

      {children}

      <Toast message={error} onDismiss={() => setError(null)} />
      <ProfileDialog
        open={dialogOpen}
        initial={profile}
        onClose={() => setDialogOpen(false)}
        onSave={save}
      />
    </AppShell>
  )
}
