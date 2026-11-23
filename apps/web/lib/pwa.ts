/**
 * Installing the game as an app (PWA). Chrome, Edge and Android browsers fire
 * `beforeinstallprompt` (from app/manifest.ts): the home page then offers an
 * install button. iPhone and iPad never do, so the page explains how instead.
 */

export const SERVICE_WORKER_URL = "/sw.js"

/**
 * Pages the worker keeps for a language, visited or not, so a solo game opens
 * without a connection (public/sw.js accepts only these).
 */
export const offlinePages = (locale: string) => [
  `/${locale}`,
  `/${locale}/solo`,
]

/** Set once the player closes the install offer, so it stays closed. */
export const INSTALL_DISMISSED_KEY = "boom:installDismissed"

type Nav = Pick<Navigator, "userAgent" | "maxTouchPoints">

/** iPhone, iPod or iPad (iPadOS presents itself as a touch-screen Mac). */
export const isIos = ({ userAgent, maxTouchPoints }: Nav) =>
  /iPhone|iPad|iPod/.test(userAgent) ||
  (/Macintosh/.test(userAgent) && maxTouchPoints > 1)

/** Already opened from the home screen, as an app. */
export const isStandalone = (win: Window) =>
  win.matchMedia?.("(display-mode: standalone)").matches === true ||
  (win.navigator as Navigator & { standalone?: boolean }).standalone === true

export function installDismissed(storage: Storage | null = safeStorage()) {
  try {
    return storage?.getItem(INSTALL_DISMISSED_KEY) != null
  } catch {
    return false
  }
}

export function dismissInstall(storage: Storage | null = safeStorage()) {
  try {
    storage?.setItem(INSTALL_DISMISSED_KEY, new Date().toISOString())
  } catch {
    // storage unavailable (private mode): the offer just comes back
  }
}

/** On an iPhone or iPad, in the browser, and not closed before. */
export const shouldShowIosHint = (win: Window, storage?: Storage | null) =>
  isIos(win.navigator) && !isStandalone(win) && !installDismissed(storage)

function safeStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** The event Chrome and Edge fire when the app can be installed. */
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}
