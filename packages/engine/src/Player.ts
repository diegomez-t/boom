import type { Card } from "./cards.js"

export type PlayerState = {
  id: string
  name: string
  avatar: string
  isBot: boolean
  isAway: boolean
  hand: Card[]
  eliminated: boolean
  left: boolean
}

export class Player {
  readonly id: string
  name: string
  avatar: string
  isBot: boolean
  isAway = false
  hand: Card[] = []
  eliminated = false
  // Left a game in progress or finished: the seat is dropped back in the lobby.
  left = false

  constructor(p: { id: string; name: string; avatar: string; isBot: boolean }) {
    this.id = p.id
    this.name = p.name
    this.avatar = p.avatar
    this.isBot = p.isBot
  }

  toState(): PlayerState {
    return {
      id: this.id,
      name: this.name,
      avatar: this.avatar,
      isBot: this.isBot,
      isAway: this.isAway,
      hand: this.hand.map((c) => ({ ...c })),
      eliminated: this.eliminated,
      left: this.left,
    }
  }

  static fromState(s: PlayerState): Player {
    const player = new Player(s)
    player.isAway = s.isAway
    player.hand = s.hand.map((c) => ({ ...c }))
    player.eliminated = s.eliminated
    player.left = s.left
    return player
  }
}
