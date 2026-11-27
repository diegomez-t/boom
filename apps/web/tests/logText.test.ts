import type { GameView, LogEvent, PlayerView } from "@boom/engine"
import { createTranslator } from "next-intl"
import { describe, expect, it } from "vitest"
import { logLine, type Translate } from "../lib/logText"
import fr from "../messages/fr.json"

const translator = createTranslator({ locale: "fr", messages: fr })
// Message keys are typed per file; logLine builds them at run time.
const t: Translate = (key, values) => translator(key as never, values as never)

const player = (id: string, name: string): PlayerView => ({
  id,
  name,
  avatar: "face-01",
  isBot: false,
  isAway: false,
  eliminated: false,
  handCount: 5,
})

const view = {
  viewerId: "me",
  players: [
    player("me", "Ana"),
    player("lina", "Lina"),
    player("hugo", "Hugo"),
    player("max", "Max"),
    player("zoe", "Zoé"),
  ],
} as GameView

const line = (event: LogEvent) =>
  logLine({ seq: 1, event, visibleTo: null }, view, t)
const text = (event: LogEvent) => line(event).text

describe("logLine", () => {
  it("says one French sentence per kind of event", () => {
    expect(
      text({
        type: "played",
        by: "lina",
        kinds: ["longue-vue"],
        effect: "longue-vue",
      }),
    ).toBe("Lina joue Longue-Vue.")
    expect(
      text({
        type: "played",
        by: "lina",
        kinds: ["tribut"],
        effect: "tribut",
        targetId: "hugo",
      }),
    ).toBe("Lina joue Tribut sur Hugo.")
    expect(
      text({
        type: "played",
        by: "hugo",
        kinds: ["planque", "planque"],
        effect: "pair",
        targetId: "lina",
      }),
    ).toBe("Hugo joue une Paire sur Lina.")
    expect(
      text({
        type: "played",
        by: "hugo",
        kinds: ["fourre-tout", "vieux-ressort", "vieux-ressort"],
        effect: "brelan",
        targetId: "max",
        named: "coupe-meche",
      }),
    ).toBe("Hugo joue un Brelan sur Max et demande Coupe-Mèche.")
    expect(text({ type: "countered", by: "zoe" })).toBe("Contrordre de Zoé.")
    expect(text({ type: "cancelled" })).toBe("L'action est annulée.")
    expect(text({ type: "drew", by: "hugo", from: "top" })).toBe(
      "Hugo pioche une carte.",
    )
    expect(text({ type: "drew", by: "hugo", from: "bottom" })).toBe(
      "Hugo pioche la carte du dessous de la Réserve.",
    )
    expect(text({ type: "defused", by: "max" })).toBe(
      "Max a replacé un Méga-Pétard.",
    )
    expect(text({ type: "exploded", by: "zoe" })).toBe(
      "Zoé a sauté sur un Méga-Pétard.",
    )
    expect(text({ type: "left", by: "zoe" })).toBe("Zoé a quitté la partie.")
    expect(text({ type: "shuffled", by: "lina" })).toBe(
      "Lina mélange la Réserve.",
    )
    expect(text({ type: "turns", playerId: "lina", owed: 2 })).toBe(
      "Lina doit jouer 2 tours.",
    )
    expect(text({ type: "card-taken", from: "lina", to: "hugo" })).toBe(
      "Hugo prend une carte à Lina.",
    )
    expect(text({ type: "nothing", from: "hugo", to: "lina" })).toBe(
      "Rien à prendre chez Hugo.",
    )
    expect(text({ type: "won", by: "lina" })).toBe("Lina gagne la partie !")
  })

  it("says « toi » (and « tu ») for the viewer", () => {
    expect(
      text({
        type: "played",
        by: "lina",
        kinds: ["colis-piege"],
        effect: "colis-piege",
        targetId: "me",
      }),
    ).toBe("Lina joue Colis Piégé sur toi.")
    expect(text({ type: "nothing", from: "me", to: "lina" })).toBe(
      "Rien à prendre chez toi.",
    )
    expect(text({ type: "drew", by: "me", from: "top" })).toBe(
      "Tu pioches une carte.",
    )
    expect(text({ type: "turns", playerId: "me", owed: 3 })).toBe(
      "Tu dois jouer 3 tours.",
    )
    expect(text({ type: "won", by: "me" })).toBe("Tu gagnes la partie !")
  })

  it("names a stolen card only when the view contains its kind", () => {
    expect(
      text({ type: "card-taken", from: "lina", to: "me", kind: "planque" }),
    ).toBe("Tu prends Planque à Lina.")
    expect(
      text({ type: "card-taken", from: "me", to: "hugo", kind: "tribut" }),
    ).toBe("Hugo te prend Tribut.")
    expect(text({ type: "card-taken", from: "lina", to: "hugo" })).not.toMatch(
      /Planque|Tribut/,
    )
  })

  it("gives the family of the card it names, to colour it", () => {
    expect(
      line({
        type: "played",
        by: "lina",
        kinds: ["colis-piege"],
        effect: "colis-piege",
        targetId: "me",
      }),
    ).toMatchObject({
      family: "esquive",
      kind: "colis-piege",
      parts: { before: "Lina joue ", card: "Colis Piégé", after: " sur toi." },
    })
    expect(line({ type: "defused", by: "max" })).toMatchObject({
      family: "danger",
      parts: { before: "Max a replacé un ", card: "Méga-Pétard", after: "." },
    })
    // A Paire names no single card: its colour is the family's.
    expect(
      line({
        type: "played",
        by: "lina",
        kinds: ["planque", "planque"],
        effect: "pair",
        targetId: "me",
      }).kind,
    ).toBeUndefined()
    expect(line({ type: "drew", by: "hugo", from: "top" })).toEqual({
      text: "Hugo pioche une carte.",
    })
  })

  it("colours the card, never a player named like it", () => {
    const named = {
      ...view,
      players: [...view.players, player("p", "Planque")],
    } as GameView
    const result = logLine(
      {
        seq: 1,
        event: {
          type: "played",
          by: "p",
          kinds: ["planque"],
          effect: "planque",
        },
        visibleTo: null,
      },
      named,
      t,
    )
    expect(result.text).toBe("Planque joue Planque.")
    expect(result.parts).toEqual({
      before: "Planque joue ",
      card: "Planque",
      after: ".",
    })
  })
})
