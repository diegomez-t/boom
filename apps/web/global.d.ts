export {}

declare global {
  interface Window {
    __boomSetTheme: (pref: "system" | "light" | "dark") => void
    /** Puts the stored theme back on <html>, e.g. after a locale change. */
    __boomApplyTheme?: () => void
  }
}
