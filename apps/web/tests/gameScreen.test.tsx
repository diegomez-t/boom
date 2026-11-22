// @vitest-environment happy-dom
import type { GameAction, GameView, LogEntry, PlayerView } from "@boom/engine"
import type { RoomState } from "@boom/protocol"
import { NextIntlClientProvider } from "next-intl"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { GameScreen } from "../components/game/GameScreen"
import { ConnectionError, type GameConnection } from "../lib/connection/types"
import fr from "../messages/fr.json"

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const player = (
  id: string,
  name: string,
  extra: Partial<PlayerView> = {},
): PlayerView => ({
  id,
  name,
  avatar: "face-01",
  isBot: false,
  isAway: false,
  eliminated: false,
  handCount: 4,
  ...extra,
})

const log: LogEntry[] = [
  { seq: 1, event: { type: "drew", by: "zoe", from: "top" }, visibleTo: null },
  { seq: 2, event: { type: "drew", by: "hugo", from: "top" }, visibleTo: null },
  { seq: 3, event: { type: "defused", by: "max" }, visibleTo: null },
  {
    seq: 4,
    event: {
      type: "played",
      by: "hugo",
      kinds: ["patate-chaude"],
      effect: "patate-chaude",
    },
    visibleTo: null,
  },
  {
    seq: 5,
    event: { type: "turns", playerId: "lina", owed: 2 },
    visibleTo: null,
  },
  {
    seq: 6,
    event: {
      type: "played",
      by: "lina",
      kinds: ["colis-piege"],
      effect: "colis-piege",
      targetId: "me",
    },
    visibleTo: null,
  },
]

const game = {
  viewerId: "me",
  code: "SOLO00",
  status: "playing",
  hostId: "me",
  players: [
    player("me", "Ana", {
      handCount: 3,
      hand: [
        { id: "c1", kind: "grand-chambard", spark: false },
        { id: "c2", kind: "colis-piege", spark: false },
        { id: "c3", kind: "boulon-rouille", spark: true },
      ],
    }),
    player("lina", "Lina", { handCount: 7 }),
    player("hugo", "Hugo", { isBot: true, handCount: 9 }),
    player("max", "Max", { isAway: true }),
    player("zoe", "Zoé", { eliminated: true, handCount: 0 }),
  ],
  currentPlayerId: "me",
  turnsOwed: 1,
  turnNumber: 12,
  reserveCount: 31,
  megaLeft: 2,
  ashesCount: 14,
  ashesTop: { id: "a1", kind: "patate-chaude", spark: false },
  pending: null,
  peek: null,
  log,
  eliminationOrder: ["zoe"],
  winnerId: null,
} as unknown as GameView

const room: RoomState = { game, turnEndsAt: null, serverNow: Date.now() }

function fakeConnection(act: (action: GameAction) => Promise<void>) {
  return {
    playerId: "me",
    subscribe(listener: (state: RoomState) => void) {
      listener(room)
      return () => {}
    },
    act: vi.fn(act),
    updateSettings: async () => {},
    addBot: async () => {},
    removeBot: async () => {},
    start: async () => {},
    replay: async () => {},
    leave: async () => {},
    dispose: () => {},
  } satisfies GameConnection
}

let root: Root | null = null
let container: HTMLElement | undefined

async function mount(connection: GameConnection) {
  const element = document.createElement("div")
  document.body.append(element)
  container = element
  root = createRoot(element)
  await act(async () =>
    root?.render(
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
        <GameScreen connection={connection} />
      </NextIntlClientProvider>,
    ),
  )
}

const screen = () => container as HTMLElement

const button = (name: string) =>
  [...screen().querySelectorAll("button")].find(
    (b) => b.getAttribute("aria-label") === name || b.textContent === name,
  ) as HTMLButtonElement

const click = (element: Element) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent("click", { bubbles: true }))
  })

afterEach(() => {
  act(() => root?.unmount())
  root = null
  container?.remove()
})

describe("GameScreen", () => {
  it("shows the hand, the opponents, the risk and the journal", async () => {
    await mount(fakeConnection(async () => {}))
    const text = screen().textContent ?? ""

    // Hand: my three cards, as buttons.
    expect(screen().querySelectorAll("[data-hand] button")).toHaveLength(3)
    // Band: the four others, never me; hidden hands are card backs only.
    const band = screen().querySelector("[data-opponents]")
    expect(band?.querySelectorAll("[data-chip]")).toHaveLength(4)
    expect(band?.textContent).not.toContain("Ana")
    expect(band?.textContent).toContain("Lina")
    expect(band?.querySelectorAll("[data-back]")).toHaveLength(7 + 9 + 4)
    // Risk.
    expect(text).toContain("Réserve : 31 cartes")
    expect(text).toContain("2 Méga-Pétards")
    expect(text).toContain("environ 1 chance sur 16")
    // Journal: the last five lines only.
    const lines = screen().querySelectorAll("[data-journal] li")
    expect(lines).toHaveLength(5)
    expect(lines[0]?.textContent).toBe("Hugo pioche une carte.")
    expect(lines[4]?.textContent).toBe("Lina joue Colis Piégé sur toi.")
  })

  it("plays a selection that needs no target", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    const play = () => button("Jouer")
    expect(play().disabled).toBe(true)

    await click(
      screen().querySelector(
        '[data-hand] [aria-label="Grand Chambard"]',
      ) as Element,
    )
    const playCard = button("Jouer Grand Chambard")
    expect(playCard.disabled).toBe(false)
    await click(playCard)
    expect(connection.act).toHaveBeenCalledWith({
      type: "play",
      cardIds: ["c1"],
    })
    // Focus moves back to the hand, off the now-disabled button.
    expect(document.activeElement).toBe(
      screen().querySelector("[data-hand] button"),
    )
  })

  it("keeps Jouer disabled with a hint when a target is needed", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    await click(
      screen().querySelector(
        '[data-hand] [aria-label="Colis Piégé"]',
      ) as Element,
    )
    expect(button("Jouer Colis Piégé").disabled).toBe(true)
    expect(screen().textContent).toContain(fr.game.hint.needsTarget)
  })

  it("a refused action shows the translated error", async () => {
    const connection = fakeConnection(() =>
      Promise.reject(new ConnectionError("invalid-turn-state")),
    )
    await mount(connection)
    await click(button("Piocher"))
    expect(connection.act).toHaveBeenCalledWith({ type: "draw" })
    expect(screen().textContent).toContain(fr.errors["invalid-turn-state"])
    // The screen stays usable.
    expect(button("Piocher").disabled).toBe(false)
  })

  it("the menu closes on Escape and on a click outside", async () => {
    await mount(fakeConnection(async () => {}))
    const menu = screen().querySelector("details") as HTMLDetailsElement
    const open = () =>
      act(async () => {
        menu.open = true
        menu.dispatchEvent(new Event("toggle"))
      })

    await open()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    })
    expect(menu.open).toBe(false)

    await open()
    await act(async () => {
      menu.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    })
    expect(menu.open).toBe(true)
    await act(async () => {
      document.body.dispatchEvent(
        new MouseEvent("pointerdown", { bubbles: true }),
      )
    })
    expect(menu.open).toBe(false)
  })
})
