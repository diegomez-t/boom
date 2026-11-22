import type { SettingsUpdate } from "@boom/engine"
import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { GameSettingsForm } from "../components/settings/GameSettingsForm"
import fr from "../messages/fr.json"

const render = (value: SettingsUpdate, mode: "solo" | "online") =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
      <GameSettingsForm value={value} onChange={() => {}} mode={mode} />
    </NextIntlClientProvider>,
  )

/** The values offered by the timer's radio group. */
const timers = (html: string) =>
  [...html.matchAll(/type="radio"[^>]*value="(\d+)"/g)].map((m) => m[1])

/** Whether the button with this accessible label is disabled. */
const disabled = (html: string, label: string) => {
  const tag = html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))
  if (!tag) throw new Error(`no button "${label}"`)
  return /\sdisabled=""/.test(tag[0])
}

describe("GameSettingsForm", () => {
  it("online and private: visibility, places and every timer, « aucun » included", () => {
    const html = render({ visibility: "private", turnDuration: 0 }, "online")
    expect(html).toContain("Visibilité")
    expect(html).toContain("Places")
    expect(timers(html)).toEqual(["0", "15", "30", "60"])
    expect(html).toContain("Aucun")
  })

  it("online and public: no « aucun » timer", () => {
    const html = render({ visibility: "public", turnDuration: 30 }, "online")
    expect(timers(html)).toEqual(["15", "30", "60"])
    expect(html).not.toContain("Aucun")
  })

  it("places go from 2 to 10", () => {
    const two = render({ maxPlayers: 2 }, "online")
    expect(disabled(two, "Une place de moins")).toBe(true)
    expect(disabled(two, "Une place de plus")).toBe(false)
    const ten = render({ maxPlayers: 10 }, "online")
    expect(disabled(ten, "Une place de moins")).toBe(false)
    expect(disabled(ten, "Une place de plus")).toBe(true)
  })

  it("solo: the timer only", () => {
    const html = render({}, "solo")
    expect(html).not.toContain("Visibilité")
    expect(html).not.toContain("Places")
    expect(timers(html)).toEqual(["0", "15", "30", "60"])
  })
})
