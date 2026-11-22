import type { PublicGameSummary } from "@boom/protocol"
import type { Room, RoomDeps } from "../room.js"
import type { Route } from "./game.js"

const CHANNEL = "lobby"

export function toSummary(room: Room): PublicGameSummary {
  const { game } = room
  const host = game.getPlayerById(game.hostId)
  const { maxPlayers, turnDuration } = game.settings.toJson()
  return {
    code: room.code,
    hostName: host?.name ?? "",
    hostAvatar: host?.avatar ?? "bot",
    players: game.players.length,
    maxPlayers: maxPlayers,
    turnDuration: turnDuration,
  }
}

const list = (d: RoomDeps) => d.store.listPublic().map(toSummary)

// Pushes the current list to everyone watching the lobby.
export function notifyLobby(d: RoomDeps) {
  d.io.to(CHANNEL).emit("lobby:games", list(d))
}

export function lobbyRoutes(socketId: string, d: RoomDeps) {
  const routes: Record<string, Route> = {
    "lobby:watch": {
      schema: null,
      fn: () => {
        d.io.in(socketId).socketsJoin(CHANNEL)
        d.io.to(socketId).emit("lobby:games", list(d))
      },
    },
    "lobby:unwatch": {
      schema: null,
      fn: () => void d.io.in(socketId).socketsLeave(CHANNEL),
    },
  }
  return routes
}
