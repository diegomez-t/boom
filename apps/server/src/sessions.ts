import { randomUUID } from "node:crypto"

export type Session = {
  token: string
  playerId: string
  name: string
  avatar: string
  gameCode: string | null
  sockets: Set<string>
  // Pending absence timer while the session has no socket.
  awayTimer?: NodeJS.Timeout
}

export class Sessions {
  private readonly byTokenMap = new Map<string, Session>()
  private readonly byPlayerIdMap = new Map<string, Session>()

  hello(p: { token?: string; name: string; avatar: string }): Session {
    const known = p.token ? this.byTokenMap.get(p.token) : undefined
    const session = known ?? {
      token: randomUUID(),
      playerId: randomUUID(),
      name: p.name,
      avatar: p.avatar,
      gameCode: null,
      sockets: new Set<string>(),
    }
    session.name = p.name
    session.avatar = p.avatar
    this.byTokenMap.set(session.token, session)
    this.byPlayerIdMap.set(session.playerId, session)
    return session
  }

  delete(session: Session) {
    clearTimeout(session.awayTimer)
    this.byTokenMap.delete(session.token)
    this.byPlayerIdMap.delete(session.playerId)
  }

  all() {
    return [...this.byTokenMap.values()]
  }

  byPlayerId(id: string) {
    return this.byPlayerIdMap.get(id)
  }
}
