"use client"

import type { PublicGameSummary } from "@boom/protocol"
import { Clock, Home, Plus } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Avatar } from "@/components/avatar/Avatar"
import { InkButton } from "@/components/ink/InkButton"
import { InkPanel } from "@/components/ink/InkPanel"
import { Toast } from "@/components/ink/Toast"
import { AppShell } from "@/components/layout/AppShell"
import { ProfileDialog } from "@/components/profile/ProfileDialog"
import { useRouter } from "@/i18n/navigation"
import { createOnlineGame, watchLobby } from "@/lib/connection/online"
import { ConnectionError } from "@/lib/connection/types"
import { loadProfile, type Profile, saveProfile } from "@/lib/profile"
import styles from "./PublicGames.module.css"

const errorCode = (reason: unknown) =>
  reason instanceof ConnectionError ? reason.code : "unknown"

/** The public games waiting for players, live, and a way to open one. */
export function PublicGames() {
  const t = useTranslations("lobby")
  const tErrors = useTranslations("errors")
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileChecked, setProfileChecked] = useState(false)
  const [games, setGames] = useState<PublicGameSummary[] | null>(null)
  // An error code, worded at render time.
  const [error, setError] = useState<string | null>(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    setProfile(loadProfile())
    setProfileChecked(true)
  }, [])

  // A profile is needed to talk to the server at all.
  useEffect(() => {
    if (!profile) return
    return watchLobby(profile, {
      onGames: setGames,
      onError: (reason) => setError(errorCode(reason)),
    })
  }, [profile])

  const create = () => {
    if (!profile) return
    setCreating(true)
    createOnlineGame(profile, { visibility: "public" }).then(
      (code) => router.push(`/game/${code}`),
      (reason: unknown) => {
        setCreating(false)
        setError(errorCode(reason))
      },
    )
  }

  return (
    <AppShell profile={profile} onEditProfile={() => setEditingProfile(true)}>
      <InkPanel level="raised" className={styles.card}>
        <header className={styles.header}>
          <InkButton
            variant="ghost"
            className={styles.home}
            aria-label={t("back")}
            icon={<Home size={20} color="currentColor" />}
            onClick={() => router.push("/")}
          />
          <h1 className={styles.title}>{t("title")}</h1>
        </header>

        {profile && games === null && (
          <p className={styles.hint}>{t("loading")}</p>
        )}

        {games?.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>{t("empty")}</p>
            <p className={styles.hint}>{t("emptyHint")}</p>
          </div>
        )}

        {games && games.length > 0 && (
          <ul className={styles.list} aria-label={t("list")}>
            {games.map((game) => (
              <GameRow
                key={game.code}
                game={game}
                onJoin={() => router.push(`/game/${game.code}`)}
              />
            ))}
          </ul>
        )}

        {profile && (
          <InkButton
            variant={games?.length === 0 ? "primary" : "secondary"}
            className={styles.create}
            disabled={creating}
            icon={<Plus size={20} color="currentColor" />}
            onClick={create}
          >
            {t("create")}
          </InkButton>
        )}
      </InkPanel>

      <Toast
        message={error && tErrors(error)}
        onDismiss={() => setError(null)}
      />
      <ProfileDialog
        open={editingProfile || (!profile && profileChecked)}
        initial={profile}
        // Without a profile the lobby cannot be watched: back home.
        onClose={() =>
          profile ? setEditingProfile(false) : router.replace("/")
        }
        onSave={(next) => {
          saveProfile(next)
          setProfile(next)
          setEditingProfile(false)
        }}
      />
    </AppShell>
  )
}

function GameRow({
  game,
  onJoin,
}: {
  game: PublicGameSummary
  onJoin: () => void
}) {
  const t = useTranslations("lobby")
  return (
    <li className={styles.row}>
      <Avatar id={game.hostAvatar} name={game.hostName} size="md" decorative />
      <div className={styles.info}>
        <span className={styles.host}>{game.hostName}</span>
        <span className={styles.meta}>
          {t("players", { count: game.players, max: game.maxPlayers })}
        </span>
        <span className={styles.meta}>
          <Clock size={14} color="currentColor" aria-hidden="true" />
          {game.turnDuration > 0
            ? t("turn", { seconds: game.turnDuration })
            : t("noLimit")}
        </span>
      </div>
      <InkButton variant="primary" onClick={onJoin}>
        {t("join")}
      </InkButton>
    </li>
  )
}
