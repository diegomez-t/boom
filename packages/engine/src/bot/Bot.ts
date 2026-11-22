import type { GameAction } from "../actions.js"
import { type CardKind, isCamelote } from "../cards.js"
import { classifyPlay } from "../combos.js"
import { GAME_STATUS } from "../constants.js"
import type { PlayEffect } from "../pending.js"
import { pickIndex, type Rng } from "../rng.js"
import type { CardView, GameView, PendingView, PlayerView } from "../view.js"
import { drawRisk } from "./risk.js"

type CounterWindow = Extract<PendingView, { type: "counter-window" }>

const LOOK_RISK = 0.2
const DODGE_RISK = 1 / 3

// Plays that hurt their target (or the next player) when they apply.
const AIMED: readonly PlayEffect[] = ["colis-piege", "tribut", "pair", "brelan"]
// Own plays worth saving with a Contrordre when they get cancelled.
const ESCAPES: readonly PlayEffect[] = [
  "patate-chaude",
  "colis-piege",
  "planque",
]

// A simple player that decides from its own view only, never the game.
export class Bot {
  private readonly rng: Rng

  constructor(p: { rng?: Rng } = {}) {
    this.rng = p.rng ?? Math.random
  }

  decide(view: GameView): GameAction | null {
    if (view.status !== GAME_STATUS.PLAYING) return null
    const me = view.viewerId
    const hand = view.players.find((p) => p.id === me)?.hand ?? []
    const pending = view.pending
    if (!pending) {
      return view.currentPlayerId === me ? this.takeTurn(view, hand) : null
    }
    switch (pending.type) {
      case "counter-window":
        if (!pending.eligible.includes(me) || pending.passed.includes(me)) {
          return null
        }
        return answerPlay(view, pending, hand)
      case "tribute":
        return pending.from === me ? giveTribute(hand) : null
      case "defuse":
        return pending.playerId === me
          ? { type: "place", position: this.bombPosition(view) }
          : null
      case "reorder":
        return pending.playerId === me ? reorderPeek(view.peek ?? []) : null
    }
  }

  private takeTurn(view: GameView, hand: CardView[]): GameAction {
    const risk = drawRisk(view)
    const peek = view.peek ?? []
    const find = (kind: CardKind) => hand.find((c) => c.kind === kind)
    const single = (kind: CardKind): GameAction | null => {
      const card = find(kind)
      return card ? { type: "play", cardIds: [card.id] } : null
    }
    const colis = (): GameAction | null => {
      const card = find("colis-piege")
      const target = card ? this.pickOpponent(view, "fewest") : null
      return card && target
        ? { type: "play", cardIds: [card.id], targetId: target.id }
        : null
    }
    const dodge = () => single("planque") ?? single("patate-chaude") ?? colis()

    if (peek[0]?.kind === "mega-petard") {
      const bottomIsMega =
        peek.length === view.reserveCount &&
        peek[peek.length - 1]?.kind === "mega-petard"
      return (
        dodge() ??
        (bottomIsMega ? null : single("fond-de-caisse")) ??
        single("grand-chambard") ?? { type: "draw" }
      )
    }
    if (risk >= LOOK_RISK && peek.length === 0) {
      const look = single("longue-vue") ?? single("main-habile")
      if (look) return look
    }
    const hasFuse = find("coupe-meche") !== undefined
    if (!hasFuse) {
      const steal = this.steal(view, hand)
      if (steal) return steal
      if (risk >= DODGE_RISK) {
        const escape = dodge()
        if (escape) return escape
      }
    }
    return { type: "draw" }
  }

  // Without a Coupe-Mèche: ask for one with a Brelan, else take any card.
  private steal(view: GameView, hand: CardView[]): GameAction | null {
    const target = this.pickOpponent(view, "most")
    if (!target) return null
    const brelan = combos(hand, 3)[0]
    if (brelan) {
      return {
        type: "play",
        cardIds: brelan.map((c) => c.id),
        targetId: target.id,
        named: "coupe-meche",
      }
    }
    const tribut = hand.find((c) => c.kind === "tribut")
    const cards = tribut ? [tribut] : combos(hand, 2)[0]
    return cards
      ? { type: "play", cardIds: cards.map((c) => c.id), targetId: target.id }
      : null
  }

  // On top (for the next player) half the time, else anywhere, so that the
  // policy does not tell the others where the Méga-Pétard went.
  private bombPosition(view: GameView): number {
    if (this.rng() < 0.5) return 0
    return pickIndex(view.reserveCount + 1, this.rng)
  }

  // Another player still in game with the most (with cards) or fewest cards.
  private pickOpponent(
    view: GameView,
    which: "most" | "fewest",
  ): PlayerView | null {
    const others = view.players.filter(
      (p) =>
        p.id !== view.viewerId &&
        !p.eliminated &&
        (which === "fewest" || p.handCount > 0),
    )
    if (others.length === 0) return null
    const counts = others.map((p) => p.handCount)
    const best = which === "most" ? Math.max(...counts) : Math.min(...counts)
    const tied = others.filter((p) => p.handCount === best)
    return tied[pickIndex(tied.length, this.rng)] ?? null
  }
}

function answerPlay(
  view: GameView,
  window: CounterWindow,
  hand: CardView[],
): GameAction {
  const me = view.viewerId
  const contrordre = hand.find((c) => c.kind === "contrordre")
  if (!contrordre) return { type: "pass" }
  const { play } = window
  const applies = window.counters.length % 2 === 0
  const hurtsMe =
    (play.effect === "patate-chaude" &&
      nextActiveAfter(view, play.by) === me) ||
    (AIMED.includes(play.effect) && play.targetId === me)
  const savesMe = play.by === me && ESCAPES.includes(play.effect)
  if ((applies && hurtsMe) || (!applies && savesMe)) {
    return { type: "counter", cardId: contrordre.id }
  }
  return { type: "pass" }
}

// The least useful card: an unpaired Camelote, a Fourre-Tout, anything but a
// Coupe-Mèche, and a Coupe-Mèche only when nothing else is left.
function giveTribute(hand: CardView[]): GameAction | null {
  const count = (kind: CardKind) => hand.filter((c) => c.kind === kind).length
  const card =
    hand.find((c) => isCamelote(c.kind) && count(c.kind) === 1) ??
    hand.find((c) => c.kind === "fourre-tout") ??
    hand.find((c) => c.kind !== "coupe-meche") ??
    hand[0]
  return card ? { type: "give", cardId: card.id } : null
}

// Seen Méga-Pétards go under the other looked-at cards, order kept.
function reorderPeek(peek: CardView[]): GameAction {
  const safe = peek.filter((c) => c.kind !== "mega-petard")
  const megas = peek.filter((c) => c.kind === "mega-petard")
  return { type: "reorder", order: [...safe, ...megas].map((c) => c.id) }
}

function nextActiveAfter(view: GameView, playerId: string): string | null {
  const { players } = view
  const start = players.findIndex((p) => p.id === playerId)
  for (let i = 1; i <= players.length; i++) {
    const candidate = players[(start + i) % players.length]
    if (candidate && !candidate.eliminated) return candidate.id
  }
  return null
}

// Legal Paires (size 2) or Brelans (size 3) in the hand, Camelotes first so
// that effect cards are kept, using as few Fourre-Tout as possible.
function combos(hand: CardView[], size: 2 | 3): CardView[][] {
  const effect = size === 2 ? "pair" : "brelan"
  const jokers = hand.filter((c) => c.kind === "fourre-tout")
  const byKind = new Map<CardKind, CardView[]>()
  for (const card of hand) {
    if (card.kind === "fourre-tout") continue
    byKind.set(card.kind, [...(byKind.get(card.kind) ?? []), card])
  }
  const camelotes: CardView[][] = []
  const others: CardView[][] = []
  for (const [kind, cards] of byKind) {
    if (isCamelote(kind)) {
      const real = cards.slice(0, size)
      const set = [...real, ...jokers.slice(0, size - real.length)]
      if (set.length === size) camelotes.push(set)
    } else if (cards.length >= size) {
      others.push(cards.slice(0, size))
    }
  }
  const jokerCount = (set: CardView[]) =>
    set.filter((c) => c.kind === "fourre-tout").length
  camelotes.sort((a, b) => jokerCount(a) - jokerCount(b))
  return [...camelotes, ...others].filter(
    (set) => classifyPlay(set.map((c) => c.kind)) === effect,
  )
}
