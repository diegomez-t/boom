"use client"

import { useEffect, useState } from "react"
import { GameScreen } from "@/components/game/GameScreen"
import { createLocalConnection } from "@/lib/connection/local"
import type { GameConnection } from "@/lib/connection/types"

/** Keeps the demo game out of the real solo save. */
function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  }
}

export function DemoTable() {
  const [connection, setConnection] = useState<GameConnection | null>(null)

  useEffect(() => {
    const conn = createLocalConnection({
      profile: { name: "Ana", avatar: "face-01" },
      botCount: 5,
      settings: { turnDuration: 30 },
      storage: memoryStorage(),
    })
    setConnection(conn)
    return () => conn.dispose()
  }, [])

  return connection && <GameScreen connection={connection} />
}
