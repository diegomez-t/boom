"use client"

import { GAME_STATUS } from "@boom/engine"
import type { ErrorCode } from "@boom/protocol"
import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { GameScreen } from "@/components/game/GameScreen"
import { AppShell } from "@/components/layout/AppShell"
import { GameNotFound } from "@/components/online/GameNotFound"
import { ReconnectBanner } from "@/components/online/ReconnectBanner"
import { WaitingRoom } from "@/components/online/WaitingRoom"
import { ProfileDialog } from "@/components/profile/ProfileDialog"
import { useRouter } from "@/i18n/navigation"
import { joinOnlineGame, onConnectionStatus } from "@/lib/connection/online"
import { ConnectionError, type GameConnection } from "@/lib/connection/types"
import { loadProfile, type Profile, saveProfile } from "@/lib/profile"
import type { ConnectionStatus } from "@/lib/socket"
import { useConnection } from "@/lib/useConnection"

/** An online game by its link: profile, join, then the lobby or the table. */
export default function OnlineGamePage() {
  const t = useTranslations("online")
  const code = useParams<{ code: string }>().code.toUpperCase()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileChecked, setProfileChecked] = useState(false)
  const [connection, setConnection] = useState<GameConnection | null>(null)
  const [failure, setFailure] = useState<ErrorCode | "unknown" | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>("online")
  const { room } = useConnection(connection)

  useEffect(() => {
    setProfile(loadProfile())
    setProfileChecked(true)
    return onConnectionStatus(setStatus)
  }, [])

  useEffect(() => {
    if (!profile) return
    let cancelled = false
    joinOnlineGame(profile, code).then(
      (joined) => {
        if (cancelled) joined.dispose()
        else setConnection(joined)
      },
      (reason: unknown) => {
        if (!cancelled)
          setFailure(
            reason instanceof ConnectionError ? reason.code : "unknown",
          )
      },
    )
    return () => {
      cancelled = true
    }
  }, [profile, code])

  // The connection is disposed on unmount or when replaced, nowhere else.
  useEffect(() => () => connection?.dispose(), [connection])

  if (failure) return <GameNotFound code={code} reason={failure} />
  if (connection && status === "lost") {
    return <GameNotFound code={code} reason="lost" />
  }

  const reconnecting = status === "reconnecting"
  const game = connection ? room?.game : undefined
  return (
    <>
      {!profile && profileChecked && (
        <ProfileDialog
          open
          initial={null}
          onClose={() => router.replace("/")}
          onSave={(next) => {
            saveProfile(next)
            setProfile(next)
          }}
        />
      )}
      {connection && game?.status === GAME_STATUS.LOBBY && (
        <div inert={reconnecting}>
          <WaitingRoom connection={connection} game={game} />
        </div>
      )}
      {connection && game && game.status !== GAME_STATUS.LOBBY && (
        <main inert={reconnecting}>
          <GameScreen
            connection={connection}
            onLeave={() => router.push("/")}
            onGone={setFailure}
          />
        </main>
      )}
      {profile && !connection && (
        <AppShell profile={profile}>
          <p role="status">{t("joining")}</p>
        </AppShell>
      )}
      {reconnecting && <ReconnectBanner />}
    </>
  )
}
