import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { AppShell } from "../components/layout/AppShell"
import fr from "../messages/fr.json"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as React.ReactNode}
    </a>
  ),
  usePathname: () => "/",
  useRouter: () => ({ replace: () => {} }),
}))

const html = renderToStaticMarkup(
  <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
    <AppShell profile={{ name: "Ada", avatar: "face-01" }}>
      <p>contenu</p>
    </AppShell>
  </NextIntlClientProvider>,
)

describe("AppShell", () => {
  it("keeps header and footer outside main", () => {
    const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? ""
    expect(main).toContain("contenu")
    expect(main).not.toContain("<header")
    expect(main).not.toContain("<footer")
    expect(html).toContain("<header")
    expect(html).toContain("<footer")
  })

  it("announces the name once: the avatar is decorative", () => {
    expect(html).not.toContain('role="img"')
  })
})
