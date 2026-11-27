import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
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

  it("credits the developer, with GitHub and LinkedIn", () => {
    expect(html).toContain("Développé par")
    expect(html).toContain('href="https://www.gomezdiego.dev/fr"')
    expect(html).toContain('href="https://github.com/diegomez-t"')
    expect(html).toContain('href="https://www.linkedin.com/in/gomez-diego-dev"')
    expect(html).toContain(">Diego Gomez</a>")
  })

  it("shows the current year outside a build", () => {
    expect(html).toContain(`© ${new Date().getFullYear()} Boom`)
  })
})

describe("Footer year in a build", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  // next.config.ts sets BOOM_BUILD_YEAR: the server's HTML and the browser
  // show the same year, even across New Year.
  it("is the build's year, the same on the server and in the browser", async () => {
    vi.stubEnv("BOOM_BUILD_YEAR", "2031")
    vi.resetModules()
    const { Footer: Fresh } = await import("../components/site/Footer")
    const built = renderToStaticMarkup(
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
        <Fresh />
      </NextIntlClientProvider>,
    )
    expect(built).toContain("© 2031 Boom")
  })

  it("is set once by the Next config", async () => {
    const { default: config } = await import("../next.config")
    expect(config.env?.BOOM_BUILD_YEAR).toBe(String(new Date().getFullYear()))
  })
})
