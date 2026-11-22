import { CARD_FAMILY, type CardKind, type CardView } from "@boom/engine"
import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { CARD_ART } from "../components/cards/art"
import { CardBack } from "../components/cards/CardBack"
import { PlayingCard } from "../components/cards/PlayingCard"
import { cardEffectKey, cardNameKey } from "../lib/cards"
import fr from "../messages/fr.json"

const KINDS = Object.keys(CARD_FAMILY) as CardKind[]

const intl = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  )

const card = (kind: CardKind, spark = false): CardView => ({
  id: `${kind}-1`,
  kind,
  spark,
})

const message = (key: string) =>
  key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      fr,
    )

describe("card message keys", () => {
  it("names and effects live under cards.<kind>", () => {
    expect(cardNameKey("mega-petard")).toBe("cards.mega-petard.name")
    expect(cardEffectKey("tribut")).toBe("cards.tribut.effect")
  })

  it.each(KINDS)("%s has a name and an effect sentence", (kind) => {
    expect(message(cardNameKey(kind))).toEqual(expect.any(String))
    expect(message(cardEffectKey(kind))).toMatch(/\.$/)
  })
})

describe("PlayingCard", () => {
  it("has one drawing per kind", () => {
    expect(Object.keys(CARD_ART).sort()).toEqual([...KINDS].sort())
  })

  it.each(KINDS)("%s renders its name, family and no inline style", (kind) => {
    const html = intl(<PlayingCard card={card(kind)} />)
    expect(html).toContain(String(message(cardNameKey(kind))))
    expect(html).toContain(`data-family="${CARD_FAMILY[kind]}"`)
    expect(html).toContain('viewBox="0 0 200 300"')
    expect(html).not.toContain("style=")
  })

  it("maps families onto data-family", () => {
    expect(intl(<PlayingCard card={card("mega-petard")} />)).toContain(
      'data-family="danger"',
    )
    expect(intl(<PlayingCard card={card("boulon-rouille")} />)).toContain(
      'data-family="camelote"',
    )
  })

  it("marks the spark series with ✦", () => {
    expect(intl(<PlayingCard card={card("planque", true)} />)).toContain("✦")
    expect(intl(<PlayingCard card={card("planque")} />)).not.toContain("✦")
  })

  it("is a named button when it can be clicked", () => {
    const html = intl(
      <PlayingCard card={card("longue-vue")} onClick={() => {}} selected />,
    )
    expect(html).toMatch(/<button[^>]*aria-label="Longue-Vue"/)
    expect(html).toContain('data-selected="true"')
  })

  it("is a disabled button when disabled", () => {
    const html = intl(
      <PlayingCard card={card("tribut")} onClick={() => {}} disabled />,
    )
    expect(html).toMatch(/<button[^>]*disabled/)
  })

  it("is a named image when it cannot be clicked", () => {
    const html = intl(<PlayingCard card={card("contrordre")} />)
    expect(html).not.toContain("<button")
    expect(html).toMatch(/role="img"[^>]*aria-label="Contrordre"/)
  })

  it("gives every card its own filter ids", () => {
    const html = intl(
      <>
        {KINDS.map((kind) => (
          <PlayingCard key={kind} card={card(kind)} />
        ))}
        <CardBack />
      </>,
    )
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(KINDS.length)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe("CardBack", () => {
  it("shows the BOOM medallion without inline style", () => {
    const html = intl(<CardBack />)
    expect(html).toContain("BOOM")
    expect(html).toContain(`aria-label="${fr.cards.back}"`)
    expect(html).not.toContain("style=")
  })

  it("shows how many cards the pile holds", () => {
    expect(intl(<CardBack count={31} />)).toMatch(/>31</)
  })
})
