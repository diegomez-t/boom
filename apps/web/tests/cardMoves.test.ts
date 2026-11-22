import type { CardView, GameView, LogEntry, LogEvent } from "@boom/engine"
import { describe, expect, it } from "vitest"
import { cardMoves, newEntries } from "../lib/cardMoves"
import { card, gameView, withHand } from "./views"

const entry = (seq: number, event: LogEvent): LogEntry => ({
  seq,
  event,
  visibleTo: null,
})

const start = entry(1, { type: "drew", by: "lina", from: "top" })
const prev = gameView({ log: [start] })

/** `prev` followed by `events`, numbered after its last entry. */
const after = (events: LogEvent[], extra: Partial<GameView> = {}) =>
  gameView({
    log: [start, ...events.map((event, i) => entry(i + 2, event))],
    ...extra,
  })

const ghost = (seq: number, i: number, kind: CardView["kind"]) => ({
  id: `ghost-${seq}-${i}`,
  kind,
  spark: false,
})

describe("cardMoves", () => {
  it("moves nothing when the journal has not moved", () => {
    expect(cardMoves(prev, prev)).toEqual([])
    expect(cardMoves(prev, { ...prev, reserveCount: 19 })).toEqual([])
  })

  it("moves nothing across a gap in the journal", () => {
    const next = gameView({
      log: [entry(9, { type: "drew", by: "hugo", from: "top" })],
    })
    // Unknown, not empty: what happened in between is lost.
    expect(newEntries(prev, next)).toBeNull()
    expect(cardMoves(prev, next)).toEqual([])
  })

  it("moves nothing from one game to another", () => {
    const next = after([{ type: "drew", by: "hugo", from: "top" }], {
      code: "OTHER0",
    })
    expect(newEntries(prev, next)).toBeNull()
    expect(cardMoves(prev, next)).toEqual([])
  })

  it("only reads the entries after the last one of prev", () => {
    const next = after([
      { type: "drew", by: "hugo", from: "top" },
      { type: "shuffled", by: "hugo" },
    ])
    expect(newEntries(prev, next)?.map((e) => e.seq)).toEqual([2, 3])
    expect(newEntries(prev, prev)).toEqual([])
  })

  it("a draw by someone else flies a back from the Réserve to them", () => {
    const next = after([{ type: "drew", by: "hugo", from: "bottom" }])
    expect(cardMoves(prev, next)).toEqual([
      { from: "reserve", to: { player: "hugo" } },
    ])
  })

  it("my draw flies my new card from the Réserve to my hand", () => {
    const drawn = card("c9", "longue-vue")
    const before = withHand(prev, [card("c1", "planque")])
    const next = withHand(after([{ type: "drew", by: "me", from: "top" }]), [
      card("c1", "planque"),
      drawn,
    ])
    expect(cardMoves(before, next)).toEqual([
      { from: "reserve", to: { player: "me" }, card: drawn },
    ])
  })

  it("my draw stays face down when my new card is not known", () => {
    // A Méga-Pétard defused: it waits off the hand, then back in the Réserve.
    const before = withHand(prev, [card("c1", "coupe-meche")])
    const next = withHand(
      after([
        { type: "drew", by: "me", from: "top" },
        { type: "defused", by: "me" },
      ]),
      [],
    )
    expect(cardMoves(before, next)).toEqual([
      { from: "reserve", to: { player: "me" } },
    ])
  })

  it("my draw stays face down when two cards came to me at once", () => {
    const given = card("c7", "coupe-meche")
    const drawn = card("c8", "planque")
    const next = withHand(
      after([
        { type: "card-taken", from: "hugo", to: "me", kind: "coupe-meche" },
        { type: "drew", by: "me", from: "top" },
      ]),
      [card("c1", "planque"), card("c2", "tribut"), given, drawn],
    )
    expect(cardMoves(prev, next)).toEqual([
      {
        from: { player: "hugo" },
        to: { player: "me" },
        card: ghost(2, 0, "coupe-meche"),
      },
      { from: "reserve", to: { player: "me" } },
    ])
  })

  it("a play flies its cards face up to the Tas de cendres", () => {
    const next = after([
      {
        type: "played",
        by: "lina",
        kinds: ["colis-piege"],
        effect: "colis-piege",
        targetId: "me",
      },
    ])
    expect(cardMoves(prev, next)).toEqual([
      {
        from: { player: "lina" },
        to: "ashes",
        card: ghost(2, 0, "colis-piege"),
      },
    ])
  })

  it("a pair flies one card per kind", () => {
    const next = after([
      {
        type: "played",
        by: "hugo",
        kinds: ["vieux-ressort", "vieux-ressort"],
        effect: "pair",
        targetId: "lina",
      },
    ])
    expect(cardMoves(prev, next).map((move) => move.card)).toEqual([
      ghost(2, 0, "vieux-ressort"),
      ghost(2, 1, "vieux-ressort"),
    ])
  })

  it("my play flies the very cards that left my hand", () => {
    const sparked = { id: "c2", kind: "tribut", spark: true } as const
    const before = withHand(prev, [card("c1", "planque"), sparked])
    const next = withHand(
      after([
        {
          type: "played",
          by: "me",
          kinds: ["tribut"],
          effect: "tribut",
          targetId: "hugo",
        },
      ]),
      [card("c1", "planque")],
    )
    expect(cardMoves(before, next)).toEqual([
      { from: { player: "me" }, to: "ashes", card: sparked },
    ])
  })

  it("a Contrordre flies face up to the Tas de cendres", () => {
    const next = after([{ type: "countered", by: "hugo" }])
    expect(cardMoves(prev, next)).toEqual([
      {
        from: { player: "hugo" },
        to: "ashes",
        card: ghost(2, 0, "contrordre"),
      },
    ])
  })

  it("a card taken between others flies face down", () => {
    const next = after([{ type: "card-taken", from: "lina", to: "hugo" }])
    expect(cardMoves(prev, next)).toEqual([
      { from: { player: "lina" }, to: { player: "hugo" } },
    ])
  })

  it("never shows a kind for a card taken between others", () => {
    // Defensive: a kind that should have been stripped stays hidden.
    const next = after([
      { type: "card-taken", from: "lina", to: "hugo", kind: "coupe-meche" },
    ])
    expect(cardMoves(prev, next)[0]?.card).toBeUndefined()
  })

  it("a card taken from me flies face up to its taker", () => {
    const before = withHand(prev, [card("c1", "planque"), card("c2", "tribut")])
    const next = withHand(
      after([{ type: "card-taken", from: "me", to: "lina", kind: "planque" }]),
      [card("c2", "tribut")],
    )
    expect(cardMoves(before, next)).toEqual([
      {
        from: { player: "me" },
        to: { player: "lina" },
        card: card("c1", "planque"),
      },
    ])
  })

  it("a card given to me flies face up into my hand", () => {
    const given = card("c7", "coupe-meche")
    const next = withHand(
      after([
        { type: "card-taken", from: "hugo", to: "me", kind: "coupe-meche" },
      ]),
      [card("c1", "planque"), card("c2", "tribut"), given],
    )
    expect(cardMoves(prev, next)).toEqual([
      { from: { player: "hugo" }, to: { player: "me" }, card: given },
    ])
  })

  it("an explosion flies the Méga-Pétard from the hand to the Tas de cendres", () => {
    const next = after([
      { type: "drew", by: "hugo", from: "top" },
      { type: "exploded", by: "hugo" },
    ])
    expect(cardMoves(prev, next)).toEqual([
      { from: "reserve", to: { player: "hugo" } },
      {
        from: { player: "hugo" },
        to: "ashes",
        card: ghost(3, 0, "mega-petard"),
      },
    ])
  })

  it("a defuse, a shuffle or a message moves nothing", () => {
    const next = after([
      { type: "defused", by: "hugo" },
      { type: "shuffled", by: "hugo" },
      { type: "turns", playerId: "lina", owed: 2 },
      { type: "nothing", from: "hugo", to: "lina" },
      { type: "cancelled" },
    ])
    expect(cardMoves(prev, next)).toEqual([])
  })

  it("the moves follow the journal's order", () => {
    const next = after([
      {
        type: "played",
        by: "lina",
        kinds: ["tribut"],
        effect: "tribut",
        targetId: "hugo",
      },
      { type: "card-taken", from: "hugo", to: "lina" },
      { type: "drew", by: "lina", from: "top" },
    ])
    expect(cardMoves(prev, next).map((move) => [move.from, move.to])).toEqual([
      [{ player: "lina" }, "ashes"],
      [{ player: "hugo" }, { player: "lina" }],
      ["reserve", { player: "lina" }],
    ])
  })
})
