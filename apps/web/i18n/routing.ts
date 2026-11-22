import { defineRouting } from "next-intl/routing"

export const routing = defineRouting({
  locales: ["fr", "en", "es", "it"],
  defaultLocale: "fr",
  // One year, as the privacy policy says (a session cookie by default).
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
})
