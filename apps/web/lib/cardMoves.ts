import type { CardKind, CardView, GameView, LogEntry } from "@boom/engine"

/** Where a card flies from or to: a pile, or a player's hand. */
export type Anchor = "reserve" | "ashes" | { player: string }

/** A card travelling; without `card` it flies face down. */
export type CardMove = { from: Anchor; to: Anchor; card?: CardView }

/**
 * The journal entries `next` adds after the last one `prev` showed, or null
 * when that cannot be known: another game, or a gap (that last entry is gone
 * from `next`, so what happened in between is lost and nothing is guessed).
 */
export function newEntries(prev: GameView, next: GameView): LogEntry[] | null {
  if (prev.code !== next.code) return null
  const last = prev.log.at(-1)?.seq
  if (last === undefined) return next.log
  if (!next.log.some((entry) => entry.seq === last)) return null
  return next.log.filter((entry) => entry.seq > last)
}

const handOf = (view: GameView) =>
  view.players.find((p) => p.id === view.viewerId)?.hand ?? []

/**
 * The cards that travelled between two states of a game, read from the new
 * journal entries. A card shows its face only when `next` already shows it
 * to this viewer: public plays, and my own cards.
 */
export function cardMoves(prev: GameView, next: GameView): CardMove[] {
  const entries = newEntries(prev, next) ?? []
  if (entries.length === 0) return []
  const me = next.viewerId
  const before = new Set(handOf(prev).map((c) => c.id))
  const after = new Set(handOf(next).map((c) => c.id))
  // My cards that left the hand, to fly the very cards (spark included).
  const lost = handOf(prev).filter((c) => !after.has(c.id))
  // A card that came into my hand is known when it is the only one that
  // did, from the only entry that brings me one.
  const gained = handOf(next).filter((c) => !before.has(c.id))
  const incoming = entries.filter(
    ({ event: e }) =>
      (e.type === "drew" && e.by === me) ||
      (e.type === "card-taken" && e.to === me),
  ).length
  const arrived = incoming === 1 && gained.length === 1 ? gained[0] : undefined

  const mine = (kind: CardKind, fallback: CardView) => {
    const index = lost.findIndex((c) => c.kind === kind)
    return index === -1 ? fallback : (lost.splice(index, 1)[0] as CardView)
  }
  const face = (by: string, kind: CardKind, seq: number, i: number) => {
    const ghost = { id: `ghost-${seq}-${i}`, kind, spark: false }
    return by === me ? mine(kind, ghost) : ghost
  }

  const moves: CardMove[] = []
  for (const { seq, event } of entries) {
    switch (event.type) {
      case "drew": {
        const move: CardMove = { from: "reserve", to: { player: event.by } }
        if (event.by === me && arrived) move.card = arrived
        moves.push(move)
        break
      }
      case "played":
        event.kinds.forEach((kind, i) => {
          const card = face(event.by, kind, seq, i)
          moves.push({ from: { player: event.by }, to: "ashes", card })
        })
        break
      case "countered":
        moves.push({
          from: { player: event.by },
          to: "ashes",
          card: face(event.by, "contrordre", seq, 0),
        })
        break
      case "card-taken": {
        const move: CardMove = {
          from: { player: event.from },
          to: { player: event.to },
        }
        const { kind } = event
        if (kind && event.from === me) move.card = face(me, kind, seq, 0)
        if (kind && event.to === me) {
          move.card =
            arrived?.kind === kind ? arrived : face(event.from, kind, seq, 0)
        }
        moves.push(move)
        break
      }
      // The hand falls into the ashes, the Méga-Pétard that blew on top.
      case "exploded":
        moves.push({
          from: { player: event.by },
          to: "ashes",
          card: face(event.by, "mega-petard", seq, 0),
        })
        break
    }
  }
  return moves
}

/** A CSS time ("480ms", or ".48s" once minified) in milliseconds. */
export const toMs = (time: string) => {
  const value = Number.parseFloat(time)
  return time.trim().endsWith("ms") ? value : value * 1000
}
