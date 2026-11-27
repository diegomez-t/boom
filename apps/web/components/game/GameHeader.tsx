"use client"

import { List, Logout, Menu } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { InkButton } from "@/components/ink/InkButton"
import type { DrawOdds } from "@/lib/risk"
import styles from "./GameHeader.module.css"

type Props = {
  odds: DrawOdds
  /** The game's setting: false hides the Réserve's count and the odds. */
  showReserve?: boolean
  /** The journal is shown; the menu switches it. */
  showJournal?: boolean
  onToggleJournal?: () => void
  onLeave: () => void
}

const em = (chunks: ReactNode) => <em>{chunks}</em>

function shut(menu: HTMLDetailsElement | null) {
  if (menu) menu.open = false
}

/** Logo, the risk of the next draw, and the menu (leave the game). */
export function GameHeader({
  odds,
  showReserve = true,
  showJournal = false,
  onToggleJournal,
  onLeave,
}: Props) {
  const t = useTranslations("game.header")
  const menu = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  const logo = t("logo")
  const mega = t("mega", { count: odds.megaLeft })
  const risk = odds.certain
    ? t("certain")
    : odds.oneIn !== null
      ? t("oneIn", { n: odds.oneIn })
      : odds.percent !== null
        ? t("percent", { p: odds.percent })
        : null

  // While open, Escape or a click outside closes the menu.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      shut(menu.current)
      menu.current?.querySelector("summary")?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) shut(menu.current)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer)
    }
  }, [open])

  const leave = () => {
    shut(menu.current)
    onLeave()
  }

  return (
    <header className={styles.header}>
      <span className={styles.logo}>
        {logo.slice(0, 1)}
        <span className={styles.accent}>{logo.slice(1, -1)}</span>
        {logo.slice(-1)}
      </span>
      <p className={styles.risk}>
        {showReserve ? (
          <>
            <span className={styles.long}>
              {t.rich(risk === null ? "riskLong" : "riskLongWith", {
                reserve: t("reserve", { count: odds.reserve }),
                mega,
                risk: risk ?? "",
                em,
              })}
            </span>
            <span className={styles.short}>
              {t.rich("riskShort", {
                short: t("short", { count: odds.reserve }),
                mega,
                em,
              })}
            </span>
          </>
        ) : (
          t.rich("megaOnly", { mega, em })
        )}
      </p>
      <details
        ref={menu}
        className={styles.menu}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className={styles.toggle} aria-label={t("menu")}>
          <Menu size={22} color="currentColor" />
        </summary>
        <div className={styles.panel}>
          {onToggleJournal && (
            <InkButton
              variant="ghost"
              icon={<List size={18} color="currentColor" />}
              aria-pressed={showJournal}
              onClick={() => {
                shut(menu.current)
                onToggleJournal()
              }}
            >
              {t(showJournal ? "hideJournal" : "showJournal")}
            </InkButton>
          )}
          <InkButton
            variant="ghost"
            icon={<Logout size={18} color="currentColor" />}
            onClick={leave}
          >
            {t("leave")}
          </InkButton>
        </div>
      </details>
    </header>
  )
}
