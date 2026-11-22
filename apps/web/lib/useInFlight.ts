"use client"

import { useEffect, useRef, useState } from "react"

/**
 * One action at a time: `start` runs a task unless one is in flight (it then
 * returns null). The guard lifts when the task settles, or as soon as
 * `state` changes (a new room state: the screen shows the outcome).
 */
export function useInFlight(state: unknown): {
  busy: boolean
  start: (task: () => Promise<void>) => Promise<void> | null
} {
  const [busy, setBusy] = useState(false)
  // Synchronous twin of `busy`: a second press lands before a re-render.
  const flying = useRef(false)
  // Which task holds the guard: an older one settling must not lift it.
  const holder = useRef(0)

  useEffect(() => {
    void state
    flying.current = false
    setBusy(false)
  }, [state])

  const start = (task: () => Promise<void>) => {
    if (flying.current) return null
    flying.current = true
    setBusy(true)
    const id = ++holder.current
    return task().finally(() => {
      if (holder.current !== id) return
      flying.current = false
      setBusy(false)
    })
  }
  return { busy, start }
}
