"use client"

import type { RoomState } from "@boom/protocol"
import { useEffect, useState } from "react"
import { clockOffset } from "./clock"
import type { GameConnection } from "./connection/types"

/**
 * Latest room state emitted by the connection (null before the first one),
 * and the offset of the server's clock from ours, recomputed on each state.
 */
export function useConnection(conn: GameConnection | null): {
  room: RoomState | null
  offset: number
} {
  const [current, setCurrent] = useState<{
    room: RoomState
    offset: number
  } | null>(null)

  useEffect(() => {
    setCurrent(null)
    return conn?.subscribe((room) =>
      setCurrent({ room, offset: clockOffset(room, Date.now()) }),
    )
  }, [conn])

  return { room: current?.room ?? null, offset: current?.offset ?? 0 }
}
