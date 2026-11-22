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
    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Not supported here (private mode, old browser): the site works the
        // same, only without the offline pages and the faster start.
      })
  }, [])
  return null
}
