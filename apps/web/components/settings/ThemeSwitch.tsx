"use client"

import { ColorTheme, Moon, Sun } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Segmented } from "@/components/ink/Segmented"
import styles from "./ThemeSwitch.module.css"

type ThemePref = "system" | "light" | "dark"

// Same storage format as the inline ThemeScript: the bare preference string.
function readPref(): ThemePref {
  try {
    const stored = localStorage.getItem("boom:theme")
    if (stored === "light" || stored === "dark") return stored
  } catch {
    // storage unavailable: fall back to system
  }
  return "system"
}

export function ThemeSwitch() {
  const t = useTranslations("settings.theme")
  const [pref, setPref] = useState<ThemePref>("system")

  useEffect(() => setPref(readPref()), [])

  const change = (next: ThemePref) => {
    setPref(next)
    window.__boomSetTheme(next)
  }

  return (
    <Segmented
      compact
      label={t("label")}
      value={pref}
      onChange={change}
      options={[
        {
          value: "system",
          label: (
            <>
              <ColorTheme size={18} color="currentColor" aria-hidden="true" />
              <span className={styles.hidden}>{t("system")}</span>
            </>
          ),
        },
        {
          value: "light",
          label: (
            <>
              <Sun size={18} color="currentColor" aria-hidden="true" />
              <span className={styles.hidden}>{t("light")}</span>
            </>
          ),
        },
        {
          value: "dark",
          label: (
            <>
              <Moon size={18} color="currentColor" aria-hidden="true" />
              <span className={styles.hidden}>{t("dark")}</span>
            </>
          ),
        },
      ]}
    />
  )
}
