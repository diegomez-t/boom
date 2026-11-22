"use client"

import { useEffect } from "react"
import { SERVICE_WORKER_URL } from "@/lib/pwa"

/**
 * Registers public/sw.js in production. In development it removes a worker
 * left by a production build on the same address, so its cache can't serve
 * stale files while you edit.
 */
export function ServiceWorker() {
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
    // loaded, so the first visit also opens offline.
    const shareLoadedFiles = (worker: ServiceWorker | null | undefined) =>
      worker?.postMessage({
        type: "cache-urls",
        urls: performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((name) => name.includes("/_next/static/")),
      })
    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => shareLoadedFiles(registration.active))
      .catch(() => {
        // Not supported here (private mode, old browser): the site works the
        // same, only without the offline pages and the faster start.
      })
  }, [])
  return null
}
