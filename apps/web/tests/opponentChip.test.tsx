import type { PlayerView } from "@boom/engine"
import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { OpponentChip } from "../components/game/OpponentChip"
import fr from "../messages/fr.json"

const hugo: PlayerView = {
  id: "hugo",
  name: "Hugo",
  avatar: "face-02",
  isBot: false,
  isAway: false,
  eliminated: false,
  handCount: 5,
}

const render = (
  player: Partial<PlayerView> = {},
  { active = false, owed = 1, isHost = false } = {},
) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
      <OpponentChip
        player={{ ...hugo, ...player }}
        active={active}
        owed={owed}
        isHost={isHost}
      />
    </NextIntlClientProvider>,
  )

describe("OpponentChip", () => {
  it("shows the name, the number of cards and one back per card", () => {
    const html = render()
    expect(html).toContain("Hugo")
    expect(html).toContain("5 cartes")
    expect(html.match(/data-back/g)).toHaveLength(5)
    expect(html).not.toContain("data-active")
  })

  it("an away player is played by a bot", () => {
    const html = render({ isAway: true })
    expect(html).toContain("data-away")
    expect(html).toContain("absent · un bot joue")
  })

  it("an eliminated player is struck out, without cards", () => {
    const html = render({ eliminated: true, handCount: 0 })
    expect(html).toContain("data-eliminated")
    expect(html).toContain("éliminé")
    expect(html).not.toContain("data-back")
  })

  it("a bot carries the bot label", () => {
    expect(render({ isBot: true })).toContain(">bot<")
    expect(render()).not.toContain(">bot<")
  })

  it("the active player shows that they play, and the turns they owe", () => {
    const html = render({}, { active: true, owed: 2 })
    expect(html).toContain("data-active")
    expect(html).toContain('aria-current="true"')
    expect(html).toContain("joue…")
    expect(html).toContain("2 tours")
  })

  it("shows no turns label for a single turn", () => {
    expect(render({}, { active: true, owed: 1 })).not.toContain("tours")
  })

  it("marks the host", () => {
    expect(render({}, { isHost: true })).toContain("hôte")
    expect(render()).not.toContain("hôte")
  })
})
