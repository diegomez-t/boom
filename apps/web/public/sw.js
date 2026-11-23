/**
 * Boom service worker.
 *
 * - Keeps the game's code, avatars and icons on the device, so the installed
 *   app starts faster.
 * - Pages come from the network first; the last copy of each visited page is
 *   kept, so a solo game (played entirely in the browser) still opens
 *   without a connection. The page also asks for its language's home and
 *   solo game to be kept, visited or not. Other pages fall back to
 *   /offline.html.
 * - The game server (/socket.io) and other domains are never touched.
 *
 * Bump VERSION when this file's caching logic or offline.html changes: Next's
 * files carry a hash in their name, so a new deploy doesn't need it.
 */
const VERSION = "v2"
const PREFIX = "boom-"
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`
const STATIC_CACHE = `${PREFIX}static-${VERSION}`
const PAGES_CACHE = `${PREFIX}pages-${VERSION}`
const AVATARS_CACHE = `${PREFIX}avatars-${VERSION}`
const OFFLINE_URL = "/offline.html"
const SHELL = [OFFLINE_URL, "/icon"]
/** The pages a page may ask to keep: a language's home and its solo game. */
const OFFLINE_PAGE = /^\/(fr|en|es|it)(\/solo)?$/
const HOME_PAGE = /^\/(fr|en|es|it)$/
/** Older entries are dropped beyond these counts. */
const MAX_STATIC_ENTRIES = 400
const MAX_PAGES = 60
const MAX_AVATARS = 60

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  const keep = [SHELL_CACHE, STATIC_CACHE, PAGES_CACHE, AVATARS_CACHE]
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && !keep.includes(name))
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith("/socket.io")) return

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(event))
    return
  }
  // Built JS/CSS/fonts: the name changes with the content, never stale.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(event))
    return
  }
  // Avatars and icons: from the device, refreshed in the background. Avatars
  // have their own cache so the build's chunks can't push them out.
  if (url.pathname.startsWith("/avatars/")) {
    event.respondWith(staleWhileRevalidate(event, AVATARS_CACHE, MAX_AVATARS))
  } else if (/^\/(icon|apple-icon)$/.test(url.pathname)) {
    event.respondWith(
      staleWhileRevalidate(event, STATIC_CACHE, MAX_STATIC_ENTRIES),
    )
  }
})

// Once the worker controls it, the page sends:
// - "cache-urls": the build files it loaded before that, so even the first
//   visit opens offline;
// - "cache-pages": its language's home and solo game, kept with the build
//   files they need, so a solo game opens offline without being visited.
self.addEventListener("message", (event) => {
  const { data } = event
  if (data?.type === "cache-urls" && Array.isArray(data.urls)) {
    const files = data.urls
      .map(sameOriginPath)
      .filter((path) => path?.startsWith("/_next/static/"))
    event.waitUntil(keepStaticFiles(files))
  } else if (data?.type === "cache-pages" && Array.isArray(data.paths)) {
    const pages = data.paths
      .map(sameOriginPath)
      .filter((path) => path && OFFLINE_PAGE.test(path))
    event.waitUntil(Promise.all(pages.map(keepPage)))
  }
})

/** The path of an address on this site, or null (another site, not text). */
const sameOriginPath = (href) => {
  if (typeof href !== "string") return null
  try {
    const url = new URL(href, self.location.origin)
    return url.origin === self.location.origin ? url.pathname : null
  } catch {
    return null
  }
}

/** Only complete, same-origin answers are worth keeping. */
const cacheable = (response) => response.ok && response.type === "basic"

/** Drops the oldest entries beyond `max` (keys come back oldest first). */
const trim = async (cache, max) => {
  const keys = await cache.keys()
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - max))
      .map((key) => cache.delete(key)),
  )
}

const store = async (name, max, request, response) => {
  const cache = await caches.open(name)
  await cache.put(request, response)
  await trim(cache, max)
}

/** Downloads the build files not kept yet; one failure doesn't stop the rest. */
const keepStaticFiles = async (paths) => {
  const cache = await caches.open(STATIC_CACHE)
  await Promise.all(
    [...new Set(paths)].map(async (path) => {
      try {
        if (await cache.match(path)) return
        const response = await fetch(path)
        if (cacheable(response)) await cache.put(path, response)
      } catch {
        // Offline or gone: the page's own visit will fetch it.
      }
    }),
  )
  await trim(cache, MAX_STATIC_ENTRIES)
}

/** The build files a page loads: scripts, styles and fonts it names. */
const staticFilesIn = (html) =>
  Array.from(
    html.matchAll(/["'(](\/_next\/static\/[^"'()\s\\]+)/g),
    (match) => match[1],
  )

/** Fetches a page and keeps it with the build files it needs. */
const keepPage = async (path) => {
  try {
    const response = await fetch(path, { cache: "no-cache" })
    if (!cacheable(response)) return
    const html = await response.clone().text()
    await store(PAGES_CACHE, MAX_PAGES, path, response)
    await keepStaticFiles(staticFilesIn(html))
  } catch {
    // Offline: kept at the next visit.
  }
}

/**
 * The site's root only redirects to a language. Offline, send the player to
 * a kept home instead: the language of their cookie, or else the home kept
 * most recently.
 */
const keptHome = async () => {
  const cache = await caches.open(PAGES_CACHE)
  const cookie = await self.cookieStore?.get("NEXT_LOCALE").catch(() => null)
  const preferred = cookie?.value ? `/${cookie.value}` : null
  if (preferred && HOME_PAGE.test(preferred) && (await cache.match(preferred)))
    return preferred
  const keys = await cache.keys()
  return (
    keys
      .map((key) => new URL(key.url).pathname)
      .reverse()
      .find((path) => HOME_PAGE.test(path)) ?? null
  )
}

const networkFirstPage = async (event) => {
  const { request } = event
  try {
    const response = await fetch(request)
    if (cacheable(response)) {
      event.waitUntil(
        store(PAGES_CACHE, MAX_PAGES, request, response.clone()).catch(
          () => {},
        ),
      )
    }
    return response
  } catch {
    const cached = await caches.match(request, { ignoreSearch: true })
    if (cached) return cached
    if (new URL(request.url).pathname === "/") {
      const home = await keptHome()
      if (home)
        return Response.redirect(new URL(home, self.location.origin).href, 302)
    }
    return (
      (await caches.match(OFFLINE_URL)) ??
      new Response("Offline", {
        status: 503,
        headers: { "Content-Type": "text/plain" },
      })
    )
  }
}

const cacheFirst = async (event) => {
  const { request } = event
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (cacheable(response)) {
    event.waitUntil(
      store(STATIC_CACHE, MAX_STATIC_ENTRIES, request, response.clone()).catch(
        () => {},
      ),
    )
  }
  return response
}

const staleWhileRevalidate = async (event, cacheName, max) => {
  const { request } = event
  const cached = await caches.match(request)
  const refresh = fetch(request).then((response) => {
    if (cacheable(response)) {
      event.waitUntil(
        store(cacheName, max, request, response.clone()).catch(() => {}),
      )
    }
    return response
  })
  if (cached) {
    event.waitUntil(refresh.catch(() => {}))
    return cached
  }
  return refresh
}
