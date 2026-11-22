// @vitest-environment happy-dom
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import ErrorPage from "../app/[locale]/error"
import fr from "../messages/fr.json"
import { button, click, mount } from "./dom"

const nav = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: Record<string, unknown>) => (
    <a href={href as string}>{children as React.ReactNode}</a>
  ),
  usePathname: () => "/solo",
  useRouter: () => nav,
}))
vi.mock("@/lib/profile", () => ({
  loadProfile: () => ({ name: "Ana", avatar: "face-01" }),
  saveProfile: () => {},
}))

describe("error page", () => {
  it("says something broke, retries, or goes home", async () => {
    const retry = vi.fn()
    const logged = vi.spyOn(console, "error").mockImplementation(() => {})
    const root = await mount(
      <ErrorPage error={new Error("boom")} retry={retry} />,
    )
    await act(async () => {})
    expect(root.querySelector("h1")?.textContent).toBe(fr.crash.title)
    expect(root.textContent).toContain(fr.crash.text)
    // Never the raw error on the page; in the console only.
    expect(root.textContent).not.toContain("boom")
    expect(logged).toHaveBeenCalledWith(new Error("boom"))
    logged.mockRestore()

    await click(button(fr.crash.retry, root))
    expect(retry).toHaveBeenCalled()
    await click(button(fr.crash.home, root))
    expect(nav.push).toHaveBeenCalledWith("/")
  })
})
