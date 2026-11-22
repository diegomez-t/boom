"use client"

import { useLocale } from "next-intl"
import { useLayoutEffect } from "react"

/**
 * The inline ThemeScript only runs on the first page load. Switching locale
 * renders a new <html> without data-theme: put the theme back before paint.
 */
export function ThemeSync() {
  const locale = useLocale()

  useLayoutEffect(() => {
    window.__boomApplyTheme?.()
  }, [locale])

  return null
}
