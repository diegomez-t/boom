import {
  actionPayloadSchema,
  botRemoveSchema,
  joinSchema,
  settingsPayloadSchema,
} from "@boom/protocol"
import type { z } from "zod"
import { generateCode } from "../code.js"
import { Room, type RoomDeps } from "../room.js"
import type { Session } from "../sessions.js"
import type { GameStore } from "../store.js"
import { RoomError } from "../validate.js"
import { notifyLobby } from "./lobby.js"

export type Route = {
  schema: z.ZodType | null
  // biome-ignore lint/suspicious/noExplicitAny: payload is validated by schema
  fn: (payload: any) => unknown
}

// The room the session currently sits in, if any.
function seatedRoom(session: Session, store: GameStore) {
  const room = session.gameCode ? store.get(session.gameCode) : undefined
  return room?.game.getPlayerById(session.playerId) ? room : undefined
}

// A room left with only bots is deleted at once. One still seating an away
// human waits for them until the empty-room TTL.
function leaveRoom(room: Room, session: Session) {
  room.leave(session)
  if (!room.hasHumanSeats()) room.close()
}

// Called when a session has no socket left or steps away from its room. After
// awayAfterMs without a game:join, the player is removed from a lobby or
// replaced by a bot in a game; a session left without a room nor a socket is
// forgotten. An absence already under way keeps its deadline.
export function scheduleAbsence(session: Session, d: RoomDeps) {
  session.awayTimer ??= setTimeout(() => {
    session.awayTimer = undefined
    const room = seatedRoom(session, d.store)
    if (room?.game.isInLobby()) leaveRoom(room, session)
    else room?.setAway(session.playerId)
    if (!seatedRoom(session, d.store) && session.sockets.size === 0) {
      d.sessions.delete(session)
    }
  }, d.timing.awayAfterMs)
  seatedRoom(session, d.store)?.checkPresence()
}

export function gameRoutes(
  session: Session,
  d: RoomDeps,
): Record<string, Route> {
  const currentRoom = () => {
    const room = seatedRoom(session, d.store)
    if (!room) throw new RoomError("not-in-game")
    return room
  }

  return {
    "game:create": {
      schema: settingsPayloadSchema,
      fn: ({ settings }: z.infer<typeof settingsPayloadSchema>) => {
        if (d.store.all().length >= d.maxRooms) {
          throw new RoomError("server-full")
        }
        const previous = seatedRoom(session, d.store)
        const code = generateCode((c) => d.store.get(c) !== undefined)
        const room = new Room({ code, host: session, settings }, d)
        d.store.set(room)
        // The room announced itself before it was in the store.
        notifyLobby(d)
        if (previous) leaveRoom(previous, session)
        return { code }
      },
    },
    "game:join": {
      schema: joinSchema,
      fn: ({ code }: z.infer<typeof joinSchema>) => {
        const room = d.store.get(code)
        if (!room) throw new RoomError("game-not-found")
        const previous = seatedRoom(session, d.store)
        // Join first: a failed join must leave the current seat untouched.
        room.join(session)
        if (previous && previous !== room) leaveRoom(previous, session)
      },
    },
    "game:leave": {
      schema: null,
      fn: () => leaveRoom(currentRoom(), session),
    },
    // Leaving the game page: the seat is kept until the absence runs out.
    "game:away": {
      schema: null,
      fn: () => {
        currentRoom().unsubscribe(session)
        scheduleAbsence(session, d)
      },
    },
    "game:start": {
      schema: null,
      fn: () => currentRoom().start(session.playerId),
    },
    "game:replay": {
      schema: null,
      fn: () => currentRoom().replay(session.playerId),
    },
    "game:settings": {
      schema: settingsPayloadSchema,
      fn: ({ settings }: z.infer<typeof settingsPayloadSchema>) =>
        currentRoom().updateSettings(session.playerId, settings),
    },
    "game:bot:add": {
      schema: null,
      fn: () => currentRoom().addBot(session.playerId),
    },
    "game:bot:remove": {
      schema: botRemoveSchema,
      fn: ({ botId }: z.infer<typeof botRemoveSchema>) =>
        currentRoom().removeBot(session.playerId, botId),
    },
    "game:action": {
      schema: actionPayloadSchema,
      fn: ({ action }: z.infer<typeof actionPayloadSchema>) =>
        currentRoom().act(session.playerId, action),
    },
  }
}
