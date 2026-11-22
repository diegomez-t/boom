import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { InkButton } from "../components/ink/InkButton"
import { InkDialog } from "../components/ink/InkDialog"
import { InkPanel } from "../components/ink/InkPanel"
import { Segmented } from "../components/ink/Segmented"
import { Stepper } from "../components/ink/Stepper"
import { Toggle } from "../components/ink/Toggle"
import fr from "../messages/fr.json"

const intl = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
      {node}
    </NextIntlClientProvider>,
  )

describe("ink kit", () => {
  it.each(["primary", "secondary", "ghost", "danger"] as const)(
    "InkButton renders data-variant=%s",
    (variant) => {
      const html = renderToStaticMarkup(
        <InkButton variant={variant}>Go</InkButton>,
      )
      expect(html).toContain(`data-variant="${variant}"`)
      expect(html).toContain('type="button"')
    },
  )

  it("InkPanel renders its level", () => {
    const html = renderToStaticMarkup(<InkPanel level="raised">x</InkPanel>)
    expect(html).toContain('data-level="raised"')
  })

  it("a closed InkDialog is not open", () => {
    const html = intl(
      <InkDialog open={false} onClose={() => {}} title="T">
        corps
      </InkDialog>,
    )
    expect(html).toContain(`aria-label="${fr.ink.close}"`)
    expect(html).toContain("<dialog")
    expect(html).not.toMatch(/<dialog[^>]*\sopen/)
  })

  it("Stepper disables minus at the minimum and plus at the maximum", () => {
    const render = (value: number) =>
      intl(
        <Stepper
          value={value}
          min={2}
          max={4}
          onChange={() => {}}
          label="Joueurs"
        />,
      )
    const button = (html: string, label: string) =>
      html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0]
    const atMin = render(2)
    expect(button(atMin, fr.ink.minus)).toContain("disabled")
    expect(button(atMin, fr.ink.plus)).not.toContain("disabled")
    expect(button(render(4), fr.ink.plus)).toContain("disabled")
  })

  it("Segmented is a radiogroup with the chosen option checked", () => {
    const html = renderToStaticMarkup(
      <Segmented
        label="Thème"
        value="b"
        onChange={() => {}}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />,
    )
    expect(html).toContain('role="radiogroup"')
    expect(html.match(/checked=""/g)).toHaveLength(1)
  })

  it("Toggle is a switch", () => {
    const html = renderToStaticMarkup(
      <Toggle checked onChange={() => {}} label="Son" />,
    )
    expect(html).toContain('role="switch"')
  })
})
