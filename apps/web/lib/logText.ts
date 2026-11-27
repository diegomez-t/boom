import {
  CARD_FAMILY,
  type CardFamily,
  type CardKind,
  type GameView,
  type LogEntry,
  type LogEvent,
} from "@boom/engine"
import { cardNameKey } from "./cards"

/** A root translator, e.g. `useTranslations()`. */
export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string

export type LogLine = {
  text: string
  /** Family of the card named in the line. */
  family?: CardFamily
  /** The card named, when it is one card (not a Paire or a Brelan). */
  kind?: CardKind
  /** `text` cut around the card's name, to colour the name alone. */
  parts?: { before: string; card: string; after: string }
}

/** Stands in for the card's name while translating, to cut the sentence. */
const MARK = "\u0000"

/** A sentence naming a card, built by `sentence(name)`, with its parts. */
function naming(
  card: string,
  family: CardFamily,
  sentence: (card: string) => string,
  kind?: CardKind,
): LogLine {
  const [before = "", ...rest] = sentence(MARK).split(MARK)
  const after = rest.join(card)
  return {
    text: before + card + after,
    family,
    ...(kind && { kind }),
    parts: { before, card, after },
  }
}

/**
 * One sentence for a journal entry, from the viewer's side: « toi » and
 * « tu » stand for the viewer. Only what the view contains is said (a card
 * taken by others has no kind in it, so it stays « une carte »).
 */
export function logLine(
  entry: LogEntry,
  view: GameView,
  t: Translate,
): LogLine {
  const me = view.viewerId
  const name = (id: string) =>
    id === me
      ? t("game.log.you")
      : (view.players.find((p) => p.id === id)?.name ?? t("game.log.someone"))
  const who = (id: string) => (id === me ? "me" : "other")
  const say = (
    key: string,
    id: string,
    values: Record<string, string | number> = {},
  ) => t(`game.log.${key}.${who(id)}`, { name: name(id), ...values })
  const withCard = (kind: CardKind, sentence: (card: string) => string) =>
    naming(t(cardNameKey(kind)), CARD_FAMILY[kind], sentence, kind)
  const event: LogEvent = entry.event

  switch (event.type) {
    case "played":
      return played(event, name, who, t)
    case "countered":
      return withCard("contrordre", (card) =>
        say("countered", event.by, { card }),
      )
    case "cancelled":
      return { text: t("game.log.cancelled") }
    case "drew":
      return {
        text: say(event.from === "top" ? "drew" : "drewBottom", event.by),
      }
    case "defused":
      return withCard("mega-petard", (card) =>
        say("defused", event.by, { card }),
      )
    case "exploded":
      return withCard("mega-petard", (card) =>
        say("exploded", event.by, { card }),
      )
    case "left":
      return { text: say("left", event.by) }
    case "shuffled":
      return { text: say("shuffled", event.by) }
    case "turns":
      return { text: say("turns", event.playerId, { owed: event.owed }) }
    case "card-taken": {
      const side =
        event.to === me ? "toMe" : event.from === me ? "fromMe" : "other"
      const values = { from: name(event.from), to: name(event.to) }
      if (!event.kind) return { text: t(`game.log.taken.${side}`, values) }
      return withCard(event.kind, (card) =>
        t(`game.log.takenCard.${side}`, { ...values, card }),
      )
    }
    case "nothing":
      return { text: t("game.log.nothing", { from: name(event.from) }) }
    case "won":
      return { text: say("won", event.by) }
  }
}

function played(
  event: Extract<LogEvent, { type: "played" }>,
  name: (id: string) => string,
  who: (id: string) => "me" | "other",
  t: Translate,
): LogLine {
  const by = who(event.by)
  const values = {
    name: name(event.by),
    target: event.targetId ? name(event.targetId) : "",
  }
  if (event.effect === "pair" || event.effect === "brelan") {
    const card = t(`game.log.combo.${event.effect}`)
    const key =
      event.effect === "pair"
        ? "pair"
        : event.named
          ? "brelan"
          : "brelanUnnamed"
    const named = event.named ? t(cardNameKey(event.named)) : ""
    return naming(card, "vol", (mark) =>
      t(`game.log.${key}.${by}`, { ...values, card: mark, named }),
    )
  }
  const kind = event.effect
  const key = event.targetId ? "playedOn" : "played"
  return naming(
    t(cardNameKey(kind)),
    CARD_FAMILY[kind],
    (mark) => t(`game.log.${key}.${by}`, { ...values, card: mark }),
    kind,
  )
}
