import type { Card, CardKind } from "../cards.js"
import { GAME_STATUS } from "../constants.js"
import { Game } from "../Game.js"
import { Player } from "../Player.js"
import { Settings, type TurnDuration } from "../Settings.js"

export type Rig = {
  players: number
  hands: Record<string, CardKind[]>
  reserve: CardKind[]
  current?: string
  turnsOwed?: number
  turnDuration?: TurnDuration
  bots?: string[]
}

export type TestClock = { now: number; advance(ms: number): void }

export function rigGame(r: Rig): { game: Game; clock: TestClock } {
  const clock: TestClock = {
    now: 0,
    advance(ms) {
      clock.now += ms
    },
  }
  const counters = new Map<CardKind, number>()
  const make = (kind: CardKind): Card => {
    const n = (counters.get(kind) ?? 0) + 1
    counters.set(kind, n)
    return { id: `${kind}-${n}`, kind, spark: false }
  }
  const settings = new Settings()
  settings.update({ turnDuration: r.turnDuration ?? 30 })
  const game = new Game({
    code: "TEST",
    hostId: "p1",
    settings,
    rng: () => 0,
    clock: () => clock.now,
  })
  for (let i = 1; i <= r.players; i++) {
    const id = `p${i}`
    const player = new Player({
      id,
      name: `Player ${i}`,
      avatar: "avatar",
      isBot: r.bots?.includes(id) ?? false,
    })
    player.hand = (r.hands[player.id] ?? []).map(make)
    game.players.push(player)
  }
  game.reserve = r.reserve.map(make)
  game.megaTotal = [
    ...game.players.flatMap((p) => p.hand),
    ...game.reserve,
  ].filter((c) => c.kind === "mega-petard").length
  game.currentPlayerId = r.current ?? "p1"
  game.turnsOwed = r.turnsOwed ?? 1
  game.turnNumber = 1
  game.status = GAME_STATUS.PLAYING
  return { game, clock }
}
