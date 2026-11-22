import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { Footer } from "../components/site/Footer"
import fr from "../messages/fr.json"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as React.ReactNode}
    </a>
  ),
}))

const html = renderToStaticMarkup(
  <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
    <Footer />
  </NextIntlClientProvider>,
)

describe("Footer", () => {
  it.each([
    ["/rules", fr.site.footer.rules],
    ["/faq", fr.site.footer.faq],
    ["/about", fr.site.footer.about],
    ["/legal", fr.site.footer.legal],
    ["/privacy", fr.site.footer.privacy],
    ["/terms", fr.site.footer.terms],
  ])("links %s", (href, label) => {
    expect(html).toContain(`href="${href}"`)
    expect(html).toContain(`>${label}</a>`)
  })

  it("shows the current year", () => {
    expect(html).toContain(`© ${new Date().getFullYear()} Boom`)
  })
})
