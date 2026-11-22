"use client"

import { ChevronDown } from "@getpapillon/papicons"
import { useLocale, useTranslations } from "next-intl"
import { usePathname, useRouter } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import styles from "./LocaleSwitch.module.css"

type Locale = (typeof routing.locales)[number]

/** A compact language picker: fits next to the theme switch on a phone. */
export function LocaleSwitch() {
  const t = useTranslations("settings.locale")
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const router = useRouter()

  return (
    <span className={styles.control}>
      <select
        className={styles.select}
        aria-label={t("label")}
        value={locale}
        onChange={(event) =>
          router.replace(pathname, { locale: event.target.value as Locale })
        }
      >
        {routing.locales.map((value) => (
          <option key={value} value={value}>
            {value.toUpperCase()}
          </option>
        ))}
      </select>
      <ChevronDown
        className={styles.chevron}
        size={16}
        color="currentColor"
        aria-hidden="true"
      />
    </span>
  )
}
