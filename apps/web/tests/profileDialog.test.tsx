import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ProfileDialog } from "../components/profile/ProfileDialog"
import fr from "../messages/fr.json"

const html = renderToStaticMarkup(
  <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
    <ProfileDialog open initial={null} onClose={() => {}} onSave={() => {}} />
  </NextIntlClientProvider>,
)

describe("ProfileDialog", () => {
  it("offers the 12 faces", () => {
    expect(html.match(/type="radio"/g)).toHaveLength(12)
  })

  it("limits the name to 20 characters", () => {
    expect(html).toContain('maxLength="20"')
  })

  it("has no avatar credit before the drawn faces exist", () => {
    expect(html).not.toContain("CC BY")
  })
})
