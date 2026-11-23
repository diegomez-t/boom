"use client"

import { useLocale } from "next-intl"
import { useEffect } from "react"
import { offlinePages, SERVICE_WORKER_URL } from "@/lib/pwa"

/**
 * Registers public/sw.js in production. In development it removes a worker
 * left by a production build on the same address, so its cache can't serve
 * stale files while you edit.
 */
export function ServiceWorker() {
  const locale = useLocale()
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const registration of registrations) registration.unregister()
        })
        .catch(() => {})
      return
    }
    // Once the worker controls the page, hand it the build files already
    // loaded, so the first visit also opens offline, and this language's home
    // and solo pages, so a solo game opens offline without being visited.
    const prepareOffline = (worker: ServiceWorker | null | undefined) => {
      worker?.postMessage({
        type: "cache-urls",
        urls: performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => name.includes("/_next/static/")),
      })
      worker?.postMessage({ type: "cache-pages", paths: offlinePages(locale) })
    }
    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => prepareOffline(registration.active))
      .catch(() => {
        // Not supported here (private mode, old browser): the site works the
        // same, only without the offline pages and the faster start.
      })
  }, [locale])
  return null
}
