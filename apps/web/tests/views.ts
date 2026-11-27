import type { CardKind, CardView, GameView, PlayerView } from "@boom/engine"

export const card = (id: string, kind: CardKind): CardView => ({
  id,
  kind,
  spark: false,
})

export const player = (
  id: string,
  name: string,
  extra: Partial<PlayerView> = {},
): PlayerView => ({
  id,
  name,
  avatar: "face-01",
  isBot: false,
  isAway: false,
  eliminated: false,
  handCount: 4,
  ...extra,
})

/** A game in progress seen by Ana ("me"), seated first; Zoé is out. */
export function gameView(extra: Partial<GameView> = {}): GameView {
  return {
    viewerId: "me",
    code: "SOLO00",
    status: "playing",
    hostId: "me",
    settings: {
      visibility: "private",
      turnDuration: 30,
      maxPlayers: 6,
      showReserveCount: true,
      deckMode: "classic",
    },
    players: [
      player("me", "Ana", {
        handCount: 2,
        hand: [card("c1", "planque"), card("c2", "tribut")],
      }),
      player("lina", "Lina", { handCount: 7 }),
      player("hugo", "Hugo", { isBot: true, handCount: 9 }),
      player("zoe", "Zoé", { eliminated: true, handCount: 0 }),
    ],
    currentPlayerId: "lina",
    turnsOwed: 1,
    turnNumber: 4,
    reserveCount: 20,
    megaLeft: 2,
    ashesCount: 3,
    ashesTop: null,
    pending: null,
    peek: null,
    log: [],
    eliminationOrder: ["zoe"],
    winnerId: null,
    ...extra,
  }
}

/** The same view with my hand replaced. */
export function withHand(view: GameView, hand: CardView[]): GameView {
  return {
    ...view,
    players: view.players.map((p) =>
      p.id === view.viewerId ? { ...p, hand, handCount: hand.length } : p,
    ),
  }
}
