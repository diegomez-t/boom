import type { GameView } from "@boom/engine"
import { NextIntlClientProvider } from "next-intl"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { WaitingRoom } from "../components/online/WaitingRoom"
import type { GameConnection } from "../lib/connection/types"
import fr from "../messages/fr.json"
import { player } from "./views"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: Record<string, unknown>) => (
    <a href={href as string} {...rest}>
      {children as React.ReactNode}
    </a>
  ),
  usePathname: () => "/game/ABCDEF",
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))

const connection = (playerId: string): GameConnection => ({
  playerId,
  subscribe: () => () => {},
  act: async () => {},
  updateSettings: async () => {},
  addBot: async () => {},
  removeBot: async () => {},
  start: async () => {},
  replay: async () => {},
  leave: async () => {},
  dispose: () => {},
})

const lobby = (players: GameView["players"]): GameView => ({
  viewerId: "ana",
  code: "ABCDEF",
  status: "lobby",
  hostId: "ana",
  settings: {
    visibility: "private",
    turnDuration: 30,
    maxPlayers: 6,
    showReserveCount: true,
    deckMode: "classic",
  },
  players,
  currentPlayerId: null,
  turnsOwed: 0,
  turnNumber: 0,
  reserveCount: 0,
  megaLeft: 0,
  ashesCount: 0,
  ashesTop: null,
  pending: null,
  peek: null,
  log: [],
  eliminationOrder: [],
  winnerId: null,
})

/** The page's own content, without the shell's theme and language switches. */
const render = (viewerId: string, game: GameView) =>
  main(
    renderToStaticMarkup(
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
        <WaitingRoom connection={connection(viewerId)} game={game} />
      </NextIntlClientProvider>,
    ),
  )

const main = (html: string) =>
  html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? ""

const startButton = (html: string) =>
  html.match(/<button[^>]*>(?:(?!<\/button>).)*Lancer la partie/)?.[0]

const ana = player("ana", "Ana")
const bot = player("bot-1", "Chandelle", { isBot: true })
const lina = player("lina", "Lina")

describe("WaitingRoom", () => {
  it("shows the code to share", () => {
    expect(render("ana", lobby([ana]))).toContain("ABCDEF")
  })

  it("« Lancer » is disabled while the host is alone", () => {
    const button = startButton(render("ana", lobby([ana])))
    expect(button).toBeDefined()
    expect(button).toContain('disabled=""')
  })

  it("« Lancer » is enabled from 2 players", () => {
    const button = startButton(render("ana", lobby([ana, bot])))
    expect(button).toBeDefined()
    expect(button).not.toContain('disabled=""')
  })

  it("the host can add and remove bots and change the settings", () => {
    const html = render("ana", lobby([ana, bot, lina]))
    expect(html).toContain("Ajouter un bot")
    expect(html).toContain('aria-label="Retirer Chandelle"')
    expect(html).not.toContain('aria-label="Retirer Lina"')
    expect(html).toContain('type="radio"')
  })

  it("crowns the host", () => {
    expect(render("lina", lobby([ana, lina]))).toContain('aria-label="Hôte"')
  })

  it("a guest reads the settings without changing them, and cannot start", () => {
    const html = render("lina", lobby([ana, bot, lina]))
    expect(html).not.toContain('type="radio"')
    expect(html).toContain("Privée")
    expect(html).toContain("30 s")
    expect(html).toMatch(/<dd>6<\/dd>/)
    expect(startButton(html)).toBeUndefined()
    expect(html).not.toContain("Ajouter un bot")
    expect(html).not.toContain("Retirer Chandelle")
    expect(html).toContain("En attente de")
  })
})
