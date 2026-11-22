"use client"

import type { GameView, SettingsUpdate } from "@boom/engine"
import { ArrowLeft, Gears, Play } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { GameScreen } from "@/components/game/GameScreen"
import { InkButton } from "@/components/ink/InkButton"
import { InkPanel } from "@/components/ink/InkPanel"
import { Stepper } from "@/components/ink/Stepper"
import { AppShell } from "@/components/layout/AppShell"
import { ProfileDialog } from "@/components/profile/ProfileDialog"
import { GameSettingsForm } from "@/components/settings/GameSettingsForm"
import { useRouter } from "@/i18n/navigation"
import {
  createLocalConnection,
  hasSoloSave,
  resumeLocalConnection,
} from "@/lib/connection/local"
import type { GameConnection } from "@/lib/connection/types"
import { loadProfile, type Profile, saveProfile } from "@/lib/profile"
import styles from "./SoloSetup.module.css"

const MIN_BOTS = 1
const MAX_BOTS = 9
const DEFAULT_BOTS = 3

/** Choose the bots and the timer (or resume the saved game), then play. */
export function SoloSetup() {
  const t = useTranslations("solo")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [saved, setSaved] = useState(false)
  const [connection, setConnection] = useState<GameConnection | null>(null)
  // Bumped for each new game: a fresh game screen, nothing kept from the last.
  const [round, setRound] = useState(0)
  const [botCount, setBotCount] = useState(DEFAULT_BOTS)
  const [settings, setSettings] = useState<SettingsUpdate>({})
  const [editingProfile, setEditingProfile] = useState(false)

  useEffect(() => {
    const stored = loadProfile()
    // The home page asks for the profile first.
    if (!stored) return void router.replace("/")
    setProfile(stored)
    setSaved(hasSoloSave())
  }, [router])

  // The live connection is disposed on unmount or when replaced, nowhere else.
  useEffect(() => () => connection?.dispose(), [connection])

  if (!profile) return null

  const play = (botCount: number, settings: SettingsUpdate) => {
    setConnection(createLocalConnection({ profile, botCount, settings }))
    setRound((n) => n + 1)
  }

  if (connection) {
    return (
      <main>
        <GameScreen
          key={round}
          connection={connection}
          onLeave={() => router.push("/")}
          onPlayAgain={(game: GameView) =>
            play(game.players.length - 1, { ...game.settings })
          }
        />
      </main>
    )
  }

  // The table seats exactly me and the bots (the default 6 places would
  // turn the 6th bot away).
  const start = () => play(botCount, { ...settings, maxPlayers: botCount + 1 })

  const resume = () => {
    const resumed = resumeLocalConnection({})
    if (resumed) setConnection(resumed)
    else setSaved(false)
  }

  return (
    <AppShell profile={profile} onEditProfile={() => setEditingProfile(true)}>
      <InkPanel level="raised" className={styles.card}>
        <header className={styles.header}>
          <InkButton
            variant="ghost"
            className={styles.back}
            aria-label={t("back")}
            icon={<ArrowLeft size={20} color="currentColor" />}
            onClick={() => router.push("/")}
          />
          <h1 className={styles.title}>{t("title")}</h1>
        </header>

        {saved && (
          <div className={styles.resume}>
            <p className={styles.hint}>{t("resumeHint")}</p>
            <InkButton
              variant="primary"
              icon={<Play size={20} color="currentColor" />}
              onClick={resume}
            >
              {t("resume")}
            </InkButton>
          </div>
        )}

        <Stepper
          value={botCount}
          min={MIN_BOTS}
          max={MAX_BOTS}
          onChange={setBotCount}
          label={t("bots")}
          decrementLabel={t("fewerBots")}
          incrementLabel={t("moreBots")}
        />

        <section className={styles.settings}>
          <h2 className={styles.heading}>
            <Gears size={18} color="currentColor" aria-hidden="true" />
            {t("settings")}
          </h2>
          <GameSettingsForm
            value={settings}
            onChange={setSettings}
            mode="solo"
          />
        </section>

        <InkButton
          variant={saved ? "secondary" : "primary"}
          icon={<Play size={20} color="currentColor" />}
          onClick={start}
        >
          {saved ? t("newGame") : t("start")}
        </InkButton>
      </InkPanel>
      <ProfileDialog
        open={editingProfile}
        initial={profile}
        onClose={() => setEditingProfile(false)}
        onSave={(next) => {
          saveProfile(next)
          setProfile(next)
          setEditingProfile(false)
        }}
      />
    </AppShell>
  )
}
