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

  it("draws each face as an image named Visage N", () => {
    const names = [...html.matchAll(/<img[^>]*alt="(Visage \d+)"/g)]
    expect(names.map((m) => m[1])).toEqual(
      Array.from({ length: 12 }, (_, i) => `Visage ${i + 1}`),
    )
    expect(html.match(/src="\/avatars\/face-\d\d\.svg"/g)).toHaveLength(12)
  })

  it("limits the name to 20 characters", () => {
    expect(html).toContain('maxLength="20"')
  })

  it("credits the faces under the grid, with their licence", () => {
    expect(html).toContain("Notionists")
    expect(html).toContain("Zoish")
    expect(html).toContain("https://creativecommons.org/publicdomain/zero/1.0/")
    expect(html).toContain("https://www.dicebear.com")
  })
})
