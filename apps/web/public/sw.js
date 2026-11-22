/**
 * Boom service worker.
 *
 * - Keeps the game's code, avatars and icons on the device, so the installed
 *   app starts faster.
 * - Pages come from the network first; the last copy of each visited page is
 *   kept, so a solo game (played entirely in the browser) still opens
 *   without a connection. Other pages fall back to /offline.html.
 * - The game server (/socket.io) and other domains are never touched.
 *
 * Bump VERSION only when this file's caching logic changes: Next's files
 * carry a hash in their name, so a new deploy doesn't need it.
 */
const VERSION = "v1"
const PREFIX = "boom-"
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`
const STATIC_CACHE = `${PREFIX}static-${VERSION}`
const PAGES_CACHE = `${PREFIX}pages-${VERSION}`
const AVATARS_CACHE = `${PREFIX}avatars-${VERSION}`
const OFFLINE_URL = "/offline.html"
const SHELL = [OFFLINE_URL, "/icon"]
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

// The page lists the build files it loaded before the worker took control:
// keep them, so even the first visit opens offline.
self.addEventListener("message", (event) => {
  const { data } = event
  if (data?.type !== "cache-urls" || !Array.isArray(data.urls)) return
  const urls = data.urls.filter(
    (href) =>
      typeof href === "string" &&
      new URL(href, self.location.origin).origin === self.location.origin &&
      new URL(href, self.location.origin).pathname.startsWith("/_next/static/"),
  )
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(urls))
      .catch(() => {}),
  )
})

/** Only complete, same-origin answers are worth keeping. */
const cacheable = (response) => response.ok && response.type === "basic"

const store = async (name, max, request, response) => {
  const cache = await caches.open(name)
  await cache.put(request, response)
  const keys = await cache.keys()
  // Keys come back oldest first.
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - max))
      .map((key) => cache.delete(key)),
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
    return (
      (await caches.match(request, { ignoreSearch: true })) ??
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
