import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import manifest from "../app/manifest"
import {
  dismissInstall,
  INSTALL_DISMISSED_KEY,
  installDismissed,
  isIos,
  shouldShowIosHint,
} from "../lib/pwa"

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  }
}

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"
const ANDROID =
  "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36"

const win = (userAgent: string, maxTouchPoints: number, standalone = false) =>
  ({
    navigator: { userAgent, maxTouchPoints, standalone },
    matchMedia: () => ({ matches: standalone }),
  }) as unknown as Window

describe("install helpers", () => {
  it("recognises iPhone and iPad (a touch-screen Mac), not Mac or Android", () => {
    expect(isIos({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
    expect(isIos({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
    expect(isIos({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
    expect(isIos({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false)
  })

  it("shows the iPhone hint in Safari only, until it is closed", () => {
    const storage = memoryStorage()
    expect(shouldShowIosHint(win(IPHONE, 5), storage)).toBe(true)
    expect(shouldShowIosHint(win(IPHONE, 5, true), storage)).toBe(false)
    expect(shouldShowIosHint(win(ANDROID, 5), storage)).toBe(false)
    dismissInstall(storage)
    expect(INSTALL_DISMISSED_KEY).toBe("boom:installDismissed")
    expect(storage.getItem(INSTALL_DISMISSED_KEY)).not.toBeNull()
    expect(installDismissed(storage)).toBe(true)
    expect(shouldShowIosHint(win(IPHONE, 5), storage)).toBe(false)
  })
})

describe("web manifest", () => {
  const app = manifest()

  it("has a name, an ink theme and PNG icons that the app serves", () => {
    expect(app.name).toBe("Boom")
    expect(app.display).toBe("standalone")
    expect(app.background_color).toBe("#fbfaf6")
    expect(app.theme_color).toBe("#fbfaf6")
    const sources = (app.icons ?? []).map((icon) => icon.src)
    expect(sources).toContain("/icon")
    for (const source of sources) {
      expect(["/icon", "/apple-icon"]).toContain(source)
    }
  })

  it("has shortcuts to pages that exist", () => {
    const urls = (app.shortcuts ?? []).map((shortcut) => shortcut.url)
    expect(urls).toEqual(["/fr/solo", "/fr/lobby", "/fr/rules"])
    for (const url of urls) {
      const route = url.replace("/fr/", "")
      const dir = join(__dirname, "../app/[locale]", route)
      expect(() => readFileSync(join(dir, "page.tsx"))).not.toThrow()
    }
  })
})

describe("service worker", () => {
  const sw = readFileSync(join(__dirname, "../public/sw.js"), "utf8")

  it("leaves the game server, other domains and non-GET requests alone", () => {
    expect(sw).toContain('url.pathname.startsWith("/socket.io")')
    expect(sw).toContain("url.origin !== self.location.origin")
    expect(sw).toContain('request.method !== "GET"')
  })

  it("uses versioned boom caches", () => {
    expect(sw).toContain('const PREFIX = "boom-"')
    expect(sw).toMatch(/const VERSION = "v\d+"/)
    expect(sw).not.toMatch(/skyoo/i)
  })
})

describe("offline page", () => {
  const page = readFileSync(join(__dirname, "../public/offline.html"), "utf8")

  it("is standalone: no inline style attribute, four languages, a retry button", () => {
    expect(page).not.toMatch(/style=/)
    for (const lang of ["fr:", "en:", "es:", "it:"]) {
      expect(page).toContain(lang)
    }
    expect(page).toContain("Réessayer")
    expect(page).toContain("prefers-color-scheme: dark")
  })

  it("links to the solo game, in the player's language", () => {
    expect(page).toMatch(/<a id="solo"[^>]* href="\/fr\/solo">Jouer seul<\/a>/)
    for (const label of ["Play solo", "Jugar solo", "Gioca da solo"]) {
      expect(page).toContain(`"${label}"`)
    }
    expect(page).toContain('"/" + lang + "/solo"')
  })
})

describe("service worker caches", () => {
  const sw = readFileSync(join(__dirname, "../public/sw.js"), "utf8")

  it("matches the icon routes exactly and keeps avatars apart", () => {
    expect(sw).toContain("/^\\/(icon|apple-icon)$/")
    expect(sw).toContain("AVATARS_CACHE")
    expect(sw).toContain('"cache-urls"')
  })
})
