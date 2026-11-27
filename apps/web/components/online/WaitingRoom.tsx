"use client"

import { type GameView, MIN_PLAYERS, type SettingsUpdate } from "@boom/engine"
import { Crown, Home, Minus, Play, Plus } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { Avatar } from "@/components/avatar/Avatar"
import { InkButton } from "@/components/ink/InkButton"
import { InkPanel } from "@/components/ink/InkPanel"
import { Toast } from "@/components/ink/Toast"
import { AppShell } from "@/components/layout/AppShell"
import { GameSettingsForm } from "@/components/settings/GameSettingsForm"
import { useRouter } from "@/i18n/navigation"
import { ConnectionError, type GameConnection } from "@/lib/connection/types"
import { ShareLink } from "./ShareLink"
import styles from "./WaitingRoom.module.css"

type Props = { connection: GameConnection; game: GameView }

/** The lobby of an online game: who is there, the settings, and « Lancer ». */
export function WaitingRoom({ connection, game }: Props) {
  const t = useTranslations("online.waiting")
  const tSettings = useTranslations("gameSettings")
  const tErrors = useTranslations("errors")
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  // The host's last change, shown at once while the server confirms it.
  const [draft, setDraft] = useState<SettingsUpdate | null>(null)

  const isHost = game.hostId === connection.playerId
  const { settings, players } = game
  const me = players.find((player) => player.id === connection.playerId)
  const enough = players.length >= MIN_PLAYERS

  const run = (task: Promise<void>) =>
    task.catch((reason: unknown) =>
      setError(
        tErrors(reason instanceof ConnectionError ? reason.code : "unknown"),
      ),
    )
  const leave = () => run(connection.leave().then(() => router.push("/")))

  return (
    // The name is locked in once seated: the profile chip is not editable.
    <AppShell profile={me ? { name: me.name, avatar: me.avatar } : null}>
      <InkPanel level="raised" className={styles.card}>
        <header className={styles.header}>
          <InkButton
            variant="ghost"
            className={styles.icon}
            aria-label={t("leave")}
            icon={<Home size={20} color="currentColor" />}
            onClick={leave}
          />
          <h1 className={styles.title}>{t("title")}</h1>
        </header>

        <ShareLink code={game.code} />

        <section className={styles.section}>
          <h2 className={styles.heading}>
            {t("players", { count: players.length, max: settings.maxPlayers })}
          </h2>
          <ul className={styles.players}>
            {players.map((player) => (
              <li key={player.id} className={styles.player}>
                <Avatar
                  id={player.avatar}
                  name={player.name}
                  size="md"
                  isBot={player.isBot}
                  decorative
                />
                <span className={styles.name}>
                  {player.name}
                  {player.isBot && (
                    <span className={styles.tag}>{t("bot")}</span>
                  )}
                </span>
                {player.id === game.hostId && (
                  <span
                    className={styles.host}
                    role="img"
                    aria-label={t("host")}
                  >
                    <Crown size={18} color="currentColor" aria-hidden="true" />
                  </span>
                )}
                {isHost && player.isBot && (
                  <InkButton
                    variant="ghost"
                    className={styles.icon}
                    aria-label={t("removeBot", { name: player.name })}
                    icon={<Minus size={18} color="currentColor" />}
                    onClick={() => run(connection.removeBot(player.id))}
                  />
                )}
              </li>
            ))}
          </ul>
          {isHost && (
            <InkButton
              icon={<Plus size={20} color="currentColor" />}
              disabled={players.length >= settings.maxPlayers}
              onClick={() => run(connection.addBot())}
            >
              {t("addBot")}
            </InkButton>
          )}
        </section>

        <section className={styles.section}>
          <h2 className={styles.heading}>{t("settings")}</h2>
          {isHost ? (
            <GameSettingsForm
              mode="online"
              value={{ ...settings, ...draft }}
              onChange={(update: SettingsUpdate) => {
                setDraft(update)
                run(
                  connection
                    .updateSettings(update)
                    .finally(() => setDraft(null)),
                )
              }}
            />
          ) : (
            <dl className={styles.summary}>
              <dt>{tSettings("visibility.label")}</dt>
              <dd>{tSettings(`visibility.${settings.visibility}`)}</dd>
              <dt>{tSettings("maxPlayers")}</dt>
              <dd>{settings.maxPlayers}</dd>
              <dt>{tSettings("turnDuration.label")}</dt>
              <dd>
                {settings.turnDuration
                  ? tSettings("turnDuration.seconds", {
                      seconds: settings.turnDuration,
                    })
                  : tSettings("turnDuration.none")}
              </dd>
              <dt>{tSettings("deckMode.label")}</dt>
              <dd>{tSettings(`deckMode.${settings.deckMode}`)}</dd>
              <dt>{tSettings("showReserveCount")}</dt>
              <dd>
                {tSettings(settings.showReserveCount ? "shown" : "hidden")}
              </dd>
            </dl>
          )}
        </section>

        {isHost ? (
          <div className={styles.start}>
            <InkButton
              variant="primary"
              icon={<Play size={20} color="currentColor" />}
              disabled={!enough}
              onClick={() => run(connection.start())}
            >
              {t("start")}
            </InkButton>
            {!enough && <p className={styles.wait}>{t("needsTwo")}</p>}
          </div>
        ) : (
          <p className={styles.wait}>{t("waitHost")}</p>
        )}
      </InkPanel>
      <Toast message={error} onDismiss={() => setError(null)} />
    </AppShell>
  )
}
