"use client"

import { useEffect, useState } from "react"

/**
 * The current time (our clock), refreshed every `everyMs` while `ticking`,
 * and no longer once it reaches `until` (a date on our clock).
 */
export function useNow(
  everyMs: number,
  ticking = true,
  until = Number.POSITIVE_INFINITY,
): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!ticking) return
    setNow(Date.now())
    if (Date.now() >= until) return
    const timer = setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= until) clearInterval(timer)
    }, everyMs)
    return () => clearInterval(timer)
  }, [everyMs, ticking, until])
  return now
}
