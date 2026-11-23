// @vitest-environment happy-dom
import { act } from "react"
import { describe, expect, it, vi } from "vitest"
import NotFound from "../app/[locale]/not-found"
import fr from "../messages/fr.json"
import { button, click, mount } from "./dom"

const nav = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: Record<string, unknown>) => (
    <a href={href as string}>{children as React.ReactNode}</a>
  ),
  usePathname: () => "/nope",
  useRouter: () => nav,
}))
vi.mock("@/lib/profile", () => ({
  loadProfile: () => null,
  saveProfile: () => {},
}))

describe("not-found page", () => {
  it("lives in the shell: one main, the footer, a way home", async () => {
    const root = await mount(<NotFound />)
    await act(async () => {})
    expect(root.querySelectorAll("main")).toHaveLength(1)
    expect(root.querySelector("footer")).not.toBeNull()
    expect(root.querySelector("h1")?.textContent).toBe(fr.notFound.title)
    await click(button(fr.notFound.home, root))
    expect(nav.push).toHaveBeenCalledWith("/")
  })
})
