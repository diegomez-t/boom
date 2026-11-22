"use client"

import { Logout, Menu } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useRef } from "react"
import { InkButton } from "@/components/ink/InkButton"
import type { drawOdds } from "@/lib/risk"
import styles from "./GameHeader.module.css"

type Props = {
  odds: ReturnType<typeof drawOdds>
  onLeave: () => void
}

/** Logo, the risk of the next draw, and the menu (leave the game). */
export function GameHeader({ odds, onLeave }: Props) {
  const t = useTranslations("game.header")
  const menu = useRef<HTMLDetailsElement>(null)
  const logo = t("logo")
  const mega = t("mega", { count: odds.megaLeft })

  const leave = () => {
    if (menu.current) menu.current.open = false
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
        <span className={styles.long}>
          {t("reserve", { count: odds.reserve })} · <em>{mega}</em>
          {odds.oneIn !== null && <> · {t("odds", { oneIn: odds.oneIn })}</>}
        </span>
        <span className={styles.short}>
          {t("short", { count: odds.reserve })} · <em>{mega}</em>
        </span>
      </p>
      <details ref={menu} className={styles.menu}>
        <summary className={styles.toggle} aria-label={t("menu")}>
          <Menu size={22} color="currentColor" />
        </summary>
        <div className={styles.panel}>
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
