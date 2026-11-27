"use client"

import {
  type DeckMode,
  MAX_PLAYERS,
  MIN_PLAYERS,
  Settings,
  type SettingsUpdate,
  type TurnDuration,
  type Visibility,
} from "@boom/engine"
import { Clock, Globe, Lock } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { Segmented } from "@/components/ink/Segmented"
import { Stepper } from "@/components/ink/Stepper"
import { Toggle } from "@/components/ink/Toggle"
import styles from "./GameSettingsForm.module.css"

type Props = {
  value: SettingsUpdate
  onChange: (value: SettingsUpdate) => void
  mode: "solo" | "online"
}

const DEFAULTS = new Settings().toJson()
const TURN_DURATIONS: TurnDuration[] = [0, 15, 30, 60]

/**
 * Boom's settings. Online: visibility and places, then for both modes the
 * timer (a public game always has one, so « aucun » goes), the deck (classic
 * or expeditive) and whether the Réserve's count shows.
 */
export function GameSettingsForm({ value, onChange, mode }: Props) {
  const t = useTranslations("gameSettings")
  const settings = { ...DEFAULTS, ...value }
  const isPublic = mode === "online" && settings.visibility === "public"
  const durations = TURN_DURATIONS.filter((seconds) => !isPublic || seconds > 0)

  const set = (update: SettingsUpdate) => onChange({ ...value, ...update })

  return (
    <div className={styles.form}>
      {mode === "online" && (
        <div className={styles.field}>
          <span className={styles.label}>{t("visibility.label")}</span>
          <Segmented<Visibility>
            label={t("visibility.label")}
            value={settings.visibility}
            onChange={(visibility) =>
              // Going public with no timer gets the default one, as the
              // engine would.
              set(
                visibility === "public" && settings.turnDuration === 0
                  ? { visibility, turnDuration: DEFAULTS.turnDuration }
                  : { visibility },
              )
            }
            options={[
              {
                value: "private",
                label: (
                  <>
                    <Lock size={16} color="currentColor" aria-hidden="true" />
                    {t("visibility.private")}
                  </>
                ),
              },
              {
                value: "public",
                label: (
                  <>
                    <Globe size={16} color="currentColor" aria-hidden="true" />
                    {t("visibility.public")}
                  </>
                ),
              },
            ]}
          />
        </div>
      )}

      {mode === "online" && (
        <Stepper
          value={settings.maxPlayers}
          min={MIN_PLAYERS}
          max={MAX_PLAYERS}
          label={t("maxPlayers")}
          decrementLabel={t("fewerPlayers")}
          incrementLabel={t("morePlayers")}
          onChange={(maxPlayers) => set({ maxPlayers })}
        />
      )}

      <div className={styles.field}>
        <span className={styles.label}>
          <Clock size={16} color="currentColor" aria-hidden="true" />
          {t("turnDuration.label")}
        </span>
        <Segmented
          compact
          label={t("turnDuration.label")}
          value={String(settings.turnDuration)}
          onChange={(next) =>
            set({ turnDuration: Number(next) as TurnDuration })
          }
          options={durations.map((seconds) => ({
            value: String(seconds),
            label: seconds
              ? t("turnDuration.seconds", { seconds })
              : t("turnDuration.none"),
          }))}
        />
        {isPublic && (
          <span className={styles.hint}>{t("turnDuration.publicHint")}</span>
        )}
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t("deckMode.label")}</span>
        <Segmented<DeckMode>
          label={t("deckMode.label")}
          value={settings.deckMode}
          onChange={(deckMode) => set({ deckMode })}
          options={[
            { value: "classic", label: t("deckMode.classic") },
            { value: "expeditive", label: t("deckMode.expeditive") },
          ]}
        />
        <span className={styles.hint}>
          {t(`deckMode.${settings.deckMode}Hint`)}
        </span>
      </div>

      <Toggle
        checked={settings.showReserveCount}
        onChange={(showReserveCount) => set({ showReserveCount })}
        label={t("showReserveCount")}
      />
    </div>
  )
}
