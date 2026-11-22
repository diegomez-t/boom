// @vitest-environment happy-dom
import { act } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { Home } from "../components/home/Home"
import { HomeAbout } from "../components/home/HomeAbout"
import type { Profile } from "../lib/profile"
import fr from "../messages/fr.json"
import { click, mount } from "./dom"

const push = vi.fn()
const session = vi.hoisted(() => ({
  profile: null as Profile | null,
  gameCode: null as string | null,
  soloSave: false,
  ensureSession: vi.fn(),
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as React.ReactNode}
    </a>
  ),
  usePathname: () => "/",
  useRouter: () => ({ push, replace: () => {} }),
}))
vi.mock("@/lib/profile", () => ({
  loadProfile: () => session.profile,
  saveProfile: () => {},
}))
vi.mock("@/lib/socket", () => ({ ensureSession: session.ensureSession }))
vi.mock("@/lib/connection/local", () => ({
  hasSoloSave: () => session.soloSave,
}))
vi.mock("@/lib/connection/online", () => ({
  createOnlineGame: vi.fn(),
}))

beforeEach(() => {
  push.mockClear()
  session.profile = { name: "Ana", avatar: "face-01" }
  session.gameCode = null
  session.soloSave = false
  session.ensureSession.mockReset()
  session.ensureSession.mockImplementation(async () => ({
    playerId: "p1",
    gameCode: session.gameCode,
  }))
})

/** Mounts the home page and lets the session answer. */
async function home() {
  const root = await mount(<Home />)
  await act(async () => {})
  return root
}

const resumes = (root: HTMLElement) =>
  [...root.querySelectorAll("button")].filter((b) =>
    b.textContent?.includes("Reprendre la partie en cours"),
  )

describe("Home", () => {
  it("offers the three ways to play and joining by code", async () => {
    const root = await home()
    // One h1: the name, then what the game is, for search engines.
    expect(root.querySelectorAll("h1")).toHaveLength(1)
    expect(root.querySelector("h1")?.textContent).toBe(
      `Boom ${fr.seo.home.h1Sub}`,
    )
    const text = root.textContent ?? ""
    expect(text).toContain("Jouer seul")
    expect(text).toContain("Créer une partie privée")
    expect(text).toContain("Parties publiques")
    expect(root.querySelector("input")).not.toBeNull()
  })

  it("offers nothing to resume when there is no game", async () => {
    const root = await home()
    expect(resumes(root)).toHaveLength(0)
  })

  it("« Reprendre la partie en cours » goes back to the online game the session is in", async () => {
    session.gameCode = "ABCDEF"
    const root = await home()
    const [resume] = resumes(root)
    expect(resume?.textContent).toContain("ABCDEF")
    await click(resume)
    expect(push).toHaveBeenCalledWith("/game/ABCDEF")
  })

  it("« Reprendre la partie en cours » goes to the solo page when a save exists", async () => {
    session.soloSave = true
    const root = await home()
    const [resume] = resumes(root)
    expect(resume).toBeDefined()
    await click(resume)
    expect(push).toHaveBeenCalledWith("/solo")
  })

  it("offers both when both exist", async () => {
    session.gameCode = "ABCDEF"
    session.soloSave = true
    const root = await home()
    expect(resumes(root)).toHaveLength(2)
  })

  it("says hello to the server only once there is a profile", async () => {
    session.profile = null
    session.soloSave = true
    const root = await home()
    expect(session.ensureSession).not.toHaveBeenCalled()
    // A solo save needs no server.
    expect(resumes(root)).toHaveLength(1)
  })

  it("a server that does not answer only hides the online game", async () => {
    session.ensureSession.mockRejectedValue(new Error("offline"))
    const root = await home()
    expect(resumes(root)).toHaveLength(0)
  })
})

describe("Home indexable block", () => {
  it("tells what Boom is, why play it, how and a short FAQ, under the actions", async () => {
    const root = await mount(
      <Home>
        <HomeAbout />
      </Home>,
    )
    await act(async () => {})
    const main = root.querySelector("main") as HTMLElement
    const headings = [...main.querySelectorAll("section > h2")].map(
      (h) => h.textContent,
    )
    const home = fr.seo.home
    expect(headings).toEqual([
      home.aboutTitle,
      home.featuresTitle,
      home.howTitle,
      home.faqTitle,
    ])
    // Below the card holding the actions.
    const actions = main.querySelector('[role="group"]') as HTMLElement
    const about = main.querySelector("section > h2") as HTMLElement
    expect(
      actions.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(main.querySelectorAll("ol > li")).toHaveLength(home.steps.length)
    expect(main.querySelectorAll("details")).toHaveLength(home.faq.length)
    const links = [...main.querySelectorAll("a")].map((a) =>
      a.getAttribute("href"),
    )
    expect(links).toEqual(expect.arrayContaining(["/rules", "/faq"]))
  })
})
