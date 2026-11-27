// @vitest-environment happy-dom
import type {
  GameAction,
  GameView,
  LogEntry,
  PendingView,
  PlayerView,
} from "@boom/engine"
import type { RoomState } from "@boom/protocol"
import { NextIntlClientProvider } from "next-intl"
import { act, type ComponentProps } from "react"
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
  settings: { visibility: "private", turnDuration: 30, maxPlayers: 6 },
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

function fakeConnection(
  act: (action: GameAction) => Promise<void>,
  initial: RoomState = room,
) {
  let current = initial
  const listeners = new Set<(state: RoomState) => void>()
  return {
    playerId: "me",
    subscribe(listener: (state: RoomState) => void) {
      listeners.add(listener)
      listener(current)
      return () => listeners.delete(listener)
    },
    /** Sends a new state, as the server would after an action. */
    emit(state: RoomState) {
      current = state
      for (const listener of listeners) listener(state)
    },
    act: vi.fn(act),
    updateSettings: async () => {},
    addBot: async () => {},
    removeBot: async () => {},
    start: async () => {},
    replay: vi.fn(async () => {}),
    leave: async () => {},
    dispose: () => {},
  } satisfies GameConnection & { emit: (state: RoomState) => void }
}

/** The test room with other game fields. */
const roomWith = (extra: Partial<GameView>): RoomState => ({
  ...room,
  game: { ...game, ...extra },
})

/** The test room with my hand replaced. */
const roomWithHand = (hand: GameView["players"][number]["hand"]) =>
  roomWith({
    players: game.players.map((p) =>
      p.id === "me" ? { ...p, hand, handCount: hand?.length ?? 0 } : p,
    ),
  })

let root: Root | null = null
let container: HTMLElement | undefined

async function mount(
  connection: GameConnection,
  props: Omit<ComponentProps<typeof GameScreen>, "connection"> = {},
) {
  const element = document.createElement("div")
  document.body.append(element)
  container = element
  root = createRoot(element)
  await act(async () =>
    root?.render(
      <NextIntlClientProvider locale="fr" messages={fr} timeZone="UTC">
        <GameScreen connection={connection} {...props} />
      </NextIntlClientProvider>,
    ),
  )
}

const screen = () => container as HTMLElement

const targetButton = (name: string) =>
  [...screen().querySelectorAll("[data-choices] button")].find(
    (b) => b.querySelector("[data-name]")?.textContent === name,
  )

const button = (name: string) =>
  [...screen().querySelectorAll("button")].find(
    (b) => b.getAttribute("aria-label") === name || b.textContent === name,
  ) as HTMLButtonElement

const click = (element: Element | null | undefined) =>
  act(async () => {
    if (!element) throw new Error("nothing to click")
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

  it("has a heading for the page, read but not shown", async () => {
    await mount(fakeConnection(async () => {}))
    const heading = screen().querySelector("h1")
    expect(heading?.textContent).toBe("Boom — partie en cours")
    expect(heading?.classList.contains("visually-hidden")).toBe(true)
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
    // Focus moves to the hand once it shows the cards left.
    await act(async () =>
      connection.emit(
        roomWithHand(game.players[0]?.hand?.filter((c) => c.id !== "c1")),
      ),
    )
    const first = screen().querySelector("[data-hand] button")
    expect(first?.getAttribute("aria-label")).toBe("Colis Piégé")
    expect(document.activeElement).toBe(first)
  })

  it("asks for a target before playing on it", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    await click(
      screen().querySelector(
        '[data-hand] [aria-label="Colis Piégé"]',
      ) as Element,
    )
    await click(button("Jouer Colis Piégé"))
    const targets = [...screen().querySelectorAll("[data-choices] button")]
    // The others still in play (Max is away, a bot plays for him), not Zoé.
    expect(
      targets.map((b) => b.querySelector("[data-name]")?.textContent),
    ).toEqual(["Lina", "Hugo", "Max"])
    await click(targets[0])
    expect(connection.act).toHaveBeenCalledWith({
      type: "play",
      cardIds: ["c2"],
      targetId: "lina",
    })
  })

  it("asks for a target, then the card, for a Brelan", async () => {
    const connection = fakeConnection(
      async () => {},
      roomWithHand([
        { id: "b1", kind: "bobine-de-fil", spark: false },
        { id: "b2", kind: "bobine-de-fil", spark: false },
        { id: "b3", kind: "bobine-de-fil", spark: false },
      ]),
    )
    await mount(connection)
    for (const card of screen().querySelectorAll("[data-hand] button")) {
      await click(card)
    }
    await click(button("Jouer le Brelan"))
    await click(targetButton("Hugo"))
    await click(button("Coupe-Mèche"))
    expect(connection.act).toHaveBeenCalledWith({
      type: "play",
      cardIds: ["b1", "b2", "b3"],
      targetId: "hugo",
      named: "coupe-meche",
    })
  })

  it("cancelling a picker keeps the selection", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    const colis = () =>
      screen().querySelector('[data-hand] [aria-label="Colis Piégé"]')
    await click(colis() as Element)
    await click(button("Jouer Colis Piégé"))
    await click(button("Annuler"))
    expect(connection.act).not.toHaveBeenCalled()
    expect(screen().querySelector("[data-choices]")).toBeNull()
    expect(colis()?.getAttribute("aria-pressed")).toBe("true")
    expect(button("Jouer Colis Piégé").disabled).toBe(false)
  })

  it("drops a picker once the play is no longer possible", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    await click(
      screen().querySelector(
        '[data-hand] [aria-label="Colis Piégé"]',
      ) as Element,
    )
    await click(button("Jouer Colis Piégé"))
    expect(screen().querySelector("[data-choices]")).not.toBeNull()
    // The turn runs out, then comes back: the picker stays closed.
    await act(async () =>
      connection.emit(roomWith({ currentPlayerId: "lina" })),
    )
    expect(screen().querySelector("[data-choices]")).toBeNull()
    await act(async () => connection.emit(room))
    expect(screen().querySelector("[data-choices]")).toBeNull()
  })

  it("sends one action per press while it is in flight", async () => {
    let finish = () => {}
    const connection = fakeConnection(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    await mount(connection)
    const draw = button("Piocher")
    await click(draw)
    await click(draw)
    expect(connection.act).toHaveBeenCalledTimes(1)
    expect(button("Piocher").disabled).toBe(true)
    await act(async () => finish())
    expect(button("Piocher").disabled).toBe(false)
  })

  it("gives one card per press while it is in flight", async () => {
    const connection = fakeConnection(
      () => new Promise<void>(() => {}),
      roomWith({
        pending: {
          type: "tribute",
          from: "me",
          to: "lina",
          endsAt: Date.now() + 15_000,
        },
      }),
    )
    await mount(connection)
    await click(
      screen().querySelector('[data-choices] [aria-label="Colis Piégé"]'),
    )
    await click(button("Donner"))
    await click(button("Donner"))
    expect(connection.act).toHaveBeenCalledTimes(1)
    expect(button("Donner").disabled).toBe(true)
  })

  it("a new state frees the actions", async () => {
    const connection = fakeConnection(() => new Promise<void>(() => {}))
    await mount(connection)
    await click(button("Piocher"))
    expect(button("Piocher").disabled).toBe(true)
    await act(async () => connection.emit({ ...room }))
    expect(button("Piocher").disabled).toBe(false)
  })

  it("the banner buttons counter and pass", async () => {
    const connection = fakeConnection(
      async () => {},
      roomWith({
        currentPlayerId: "lina",
        players: game.players.map((p) =>
          p.id === "me"
            ? {
                ...p,
                hand: [{ id: "k1", kind: "contrordre", spark: false }],
                handCount: 1,
              }
            : p,
        ),
        pending: {
          type: "counter-window",
          play: {
            by: "lina",
            kinds: ["colis-piege"],
            effect: "colis-piege",
            targetId: "me",
          },
          counters: [],
          eligible: ["me", "hugo", "max"],
          passed: [],
          endsAt: Date.now() + 3000,
        },
      }),
    )
    await mount(connection)
    await click(button("Contrordre"))
    expect(connection.act).toHaveBeenLastCalledWith({
      type: "counter",
      cardId: "k1",
    })
    await click(button("Laisser passer"))
    expect(connection.act).toHaveBeenLastCalledWith({ type: "pass" })
  })

  it("keeps my peek in view while someone else reorders", async () => {
    const peek = [{ id: "r1", kind: "planque" as const, spark: false }]
    const theirs = fakeConnection(
      async () => {},
      roomWith({ peek, pending: { type: "reorder", playerId: "lina" } }),
    )
    await mount(theirs)
    expect(screen().querySelector("[data-peek]")).not.toBeNull()
  })

  it("hides my peek behind my own reorder dialog", async () => {
    const peek = [{ id: "r1", kind: "planque" as const, spark: false }]
    const mine = fakeConnection(
      async () => {},
      roomWith({ peek, pending: { type: "reorder", playerId: "me" } }),
    )
    await mount(mine)
    expect(screen().querySelector("[data-peek]")).toBeNull()
    expect(button("Valider l'ordre")).toBeDefined()
  })

  it("asks me for a card when I owe a Tribut", async () => {
    const connection = fakeConnection(
      async () => {},
      roomWith({
        pending: {
          type: "tribute",
          from: "me",
          to: "lina",
          endsAt: Date.now() + 15_000,
        },
      }),
    )
    await mount(connection)
    expect(screen().textContent).toContain("Choisis la carte à donner à Lina.")
    await click(
      screen().querySelector('[data-choices] [aria-label="Colis Piégé"]'),
    )
    await click(button("Donner"))
    expect(connection.act).toHaveBeenCalledWith({ type: "give", cardId: "c2" })
  })

  it("asks me where the Méga-Pétard goes, and only me", async () => {
    const mine = fakeConnection(
      async () => {},
      roomWith({
        reserveCount: 10,
        pending: {
          type: "defuse",
          playerId: "me",
          endsAt: Date.now() + 30_000,
        },
      }),
    )
    await mount(mine)
    await click(button("dessous"))
    await click(button("Replacer ici"))
    expect(mine.act).toHaveBeenCalledWith({ type: "place", position: 10 })
  })

  it("tells the others who is choosing, nothing more", async () => {
    const theirs = fakeConnection(
      async () => {},
      roomWith({
        currentPlayerId: "lina",
        pending: {
          type: "defuse",
          playerId: "lina",
          endsAt: Date.now() + 30_000,
        },
      }),
    )
    await mount(theirs)
    expect(screen().querySelector('input[type="range"]')).toBeNull()
    expect(screen().textContent).toContain(
      "Lina choisit où replacer le Méga-Pétard…",
    )
  })

  it("shows the counter window to everyone", async () => {
    const connection = fakeConnection(
      async () => {},
      roomWith({
        currentPlayerId: "lina",
        pending: {
          type: "counter-window",
          play: {
            by: "lina",
            kinds: ["colis-piege"],
            effect: "colis-piege",
            targetId: "hugo",
          },
          counters: [],
          eligible: ["me", "hugo", "max"],
          passed: [],
          endsAt: Date.now() + 3000,
        },
      }),
    )
    await mount(connection)
    expect(screen().textContent).toContain("Lina joue Colis Piégé sur Hugo.")
  })

  it("offers the host a new game when it is over", async () => {
    const connection = fakeConnection(
      async () => {},
      roomWith({
        status: "finished",
        currentPlayerId: null,
        winnerId: "lina",
        eliminationOrder: ["zoe", "max", "hugo", "me"],
      }),
    )
    await mount(connection)
    expect(screen().textContent).toContain("Lina gagne la partie !")
    await click(button("Rejouer"))
    expect(connection.replay).toHaveBeenCalled()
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

  it("a refusal saying the game or my seat is gone hands over to the page", async () => {
    for (const code of ["not-in-game", "game-not-found"] as const) {
      const onGone = vi.fn()
      const connection = fakeConnection(() =>
        Promise.reject(new ConnectionError(code)),
      )
      await mount(connection, { onGone })
      await click(button("Piocher"))
      expect(onGone).toHaveBeenCalledWith(code)
      expect(screen().querySelector("[role='status']")?.textContent).toBe("")
      act(() => root?.unmount())
      container?.remove()
    }
  })

  it("a refusal while a dialog is open shows in the dialog", async () => {
    const connection = fakeConnection(
      () => Promise.reject(new ConnectionError("not-eligible")),
      roomWith({
        pending: {
          type: "tribute",
          from: "me",
          to: "lina",
          endsAt: Date.now() + 15_000,
        },
      }),
    )
    await mount(connection)
    await click(
      screen().querySelector('[data-choices] [aria-label="Colis Piégé"]'),
    )
    await click(button("Donner"))
    const alert = screen().querySelector("dialog [role='alert']")
    expect(alert?.textContent).toBe(fr.errors["not-eligible"])
    // Not behind the modal dialog, where no one would see it.
    expect(screen().querySelector("[role='status']")?.textContent).toBe("")
  })

  it("shows the journal only when asked, and remembers it", async () => {
    localStorage.removeItem("boom:journal")
    await mount(fakeConnection(async () => {}))
    const wrapper = () =>
      screen().querySelector("[data-journal]")?.parentElement as HTMLElement
    // Hidden from sight, still read out by screen readers.
    expect(wrapper().classList.contains("visually-hidden")).toBe(true)
    await click(button("Afficher le registre"))
    expect(wrapper().classList.contains("visually-hidden")).toBe(false)
    expect(localStorage.getItem("boom:journal")).toBe("true")
    await click(button("Masquer le registre"))
    expect(wrapper().classList.contains("visually-hidden")).toBe(true)
    localStorage.removeItem("boom:journal")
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

  it("marks the places cards fly between", async () => {
    await mount(fakeConnection(async () => {}))
    for (const anchor of ["reserve", "ashes", "player:me", "player:hugo"]) {
      expect(screen().querySelector(`[data-anchor="${anchor}"]`)).not.toBeNull()
    }
  })

  it("bursts the chip of whoever just exploded, not of those out before", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    expect(screen().querySelector("[data-explosion]")).toBeNull()

    const exploded: LogEntry = {
      seq: 7,
      event: { type: "exploded", by: "hugo" },
      visibleTo: null,
    }
    const state = roomWith({
      log: [...log, exploded],
      players: game.players.map((p) =>
        p.id === "hugo" ? { ...p, eliminated: true, handCount: 0 } : p,
      ),
    })
    await act(async () => connection.emit(state))
    const chip = (id: string) =>
      screen().querySelector(`[data-anchor="player:${id}"]`)
    expect(chip("hugo")?.querySelector("[data-explosion]")).not.toBeNull()
    expect(chip("zoe")?.querySelector("[data-explosion]")).toBeNull()
  })

  it("stamps the banner when a Contrordre lands", async () => {
    const counterWindow: Extract<PendingView, { type: "counter-window" }> = {
      type: "counter-window",
      play: {
        by: "lina",
        kinds: ["colis-piege"],
        effect: "colis-piege",
        targetId: "hugo",
      },
      counters: [],
      eligible: ["me", "hugo", "max"],
      passed: [],
      endsAt: Date.now() + 3000,
    }
    const connection = fakeConnection(
      async () => {},
      roomWith({ currentPlayerId: "lina", pending: counterWindow }),
    )
    await mount(connection)
    expect(screen().querySelector("[data-stamp]")).toBeNull()

    const countered: LogEntry = {
      seq: 7,
      event: { type: "countered", by: "hugo" },
      visibleTo: null,
    }
    const state = roomWith({
      currentPlayerId: "lina",
      log: [...log, countered],
      pending: {
        ...counterWindow,
        counters: ["hugo"],
        eligible: ["me", "lina", "max"],
      },
    })
    await act(async () => connection.emit(state))
    expect(screen().querySelector("[data-stamp]")).not.toBeNull()
  })

  it("an explosion already in the journal sets nothing off", async () => {
    const exploded: LogEntry = {
      seq: 7,
      event: { type: "exploded", by: "hugo" },
      visibleTo: null,
    }
    await mount(
      fakeConnection(
        async () => {},
        roomWith({
          log: [...log, exploded],
          players: game.players.map((p) =>
            p.id === "hugo" ? { ...p, eliminated: true, handCount: 0 } : p,
          ),
        }),
      ),
    )
    expect(screen().querySelector("[data-explosion]")).toBeNull()
  })

  it("a new game clears the bursts of the last one", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    const exploded: LogEntry = {
      seq: 7,
      event: { type: "exploded", by: "hugo" },
      visibleTo: null,
    }
    await act(async () =>
      connection.emit(roomWith({ log: [...log, exploded] })),
    )
    expect(screen().querySelector("[data-explosion]")).not.toBeNull()
    await act(async () =>
      connection.emit(roomWith({ code: "NEW000", log: [] })),
    )
    expect(screen().querySelector("[data-explosion]")).toBeNull()
  })

  it("tells me I blew up, where my hand was, with no actions left", async () => {
    const connection = fakeConnection(async () => {})
    await mount(connection)
    const exploded: LogEntry = {
      seq: 7,
      event: { type: "exploded", by: "me" },
      visibleTo: null,
    }
    const state = roomWith({
      currentPlayerId: "lina",
      log: [...log, exploded],
      players: game.players.map((p) =>
        p.id === "me" ? { ...p, eliminated: true, hand: [], handCount: 0 } : p,
      ),
    })
    await act(async () => connection.emit(state))
    const panel = screen().querySelector('[data-anchor="player:me"]')
    expect(panel?.textContent).toContain("Tu as sauté !")
    expect(panel?.textContent).toContain("Tu regardes la fin de la partie.")
    expect(panel?.querySelector("[data-explosion]")).not.toBeNull()
    expect(button("Piocher")).toBeUndefined()
    expect(screen().querySelector("[data-hand]")).toBeNull()
  })

  it("says how many turns I still owe on my turn", async () => {
    await mount(fakeConnection(async () => {}, roomWith({ turnsOwed: 2 })))
    const bar = () => screen().querySelector("section[aria-label='Actions']")
    expect(bar()?.textContent).toContain("Ton tour · 2 tours")
    act(() => root?.unmount())
    container?.remove()

    const timed = {
      ...roomWith({ turnsOwed: 3 }),
      turnEndsAt: Date.now() + 12_000,
      serverNow: Date.now(),
    }
    await mount(fakeConnection(async () => {}, timed))
    expect(bar()?.textContent).toContain("Ton tour · 3 tours · 0:12")
  })

  it("says nothing of owed turns when I owe one", async () => {
    await mount(fakeConnection(async () => {}))
    const bar = screen().querySelector("section[aria-label='Actions'] p")
    expect(bar?.textContent).toBe("Ton tour")
  })

  describe("once I am out", () => {
    const out = roomWith({
      currentPlayerId: "lina",
      players: game.players.map((p) =>
        p.id === "me" ? { ...p, eliminated: true, hand: [], handCount: 0 } : p,
      ),
    })

    it("solo: offers a new game with the same table, or home", async () => {
      const onPlayAgain = vi.fn()
      const onLeave = vi.fn()
      const connection = fakeConnection(async () => {}, out)
      const leave = vi.spyOn(connection, "leave")
      await mount(connection, { onPlayAgain, onLeave })
      const panel = screen().querySelector('[data-anchor="player:me"]')
      await click(button("Rejouer"))
      expect(onPlayAgain).toHaveBeenCalledWith(out.game)
      await click(panel?.querySelector("button:last-of-type"))
      expect(leave).toHaveBeenCalled()
      expect(onLeave).toHaveBeenCalled()
    })

    it("online: offers home only", async () => {
      await mount(fakeConnection(async () => {}, out))
      const panel = screen().querySelector('[data-anchor="player:me"]')
      const labels = [...(panel?.querySelectorAll("button") ?? [])].map(
        (b) => b.textContent,
      )
      expect(labels).toEqual([fr.game.out.home])
    })
  })

  describe("card flights", () => {
    const drew: LogEntry = {
      seq: 7,
      event: { type: "drew", by: "hugo", from: "top" },
      visibleTo: null,
    }
    const flights = () => screen().querySelectorAll("[data-flights] > *")

    // happy-dom lays nothing out: give every element a box to fly between.
    const withBoxes = () =>
      vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(10, 10, 84, 126))

    afterEach(() => vi.restoreAllMocks())

    it("flies a card for a new journal entry", async () => {
      withBoxes()
      const connection = fakeConnection(async () => {})
      await mount(connection)
      await act(async () => connection.emit(roomWith({ log: [...log, drew] })))
      expect(flights()).toHaveLength(1)
    })

    it("never slides a card in from the corner of the screen", async () => {
      withBoxes()
      const animate = vi.spyOn(HTMLElement.prototype, "animate")
      const connection = fakeConnection(async () => {})
      await mount(connection)
      const played: LogEntry = {
        seq: 7,
        event: {
          type: "played",
          by: "hugo",
          kinds: ["planque"],
          effect: "planque",
        },
        visibleTo: null,
      }
      await act(async () =>
        connection.emit(roomWith({ log: [...log, played] })),
      )
      // The Planque flies in, and the Patate Chaude under it holds still.
      expect(flights()).toHaveLength(2)
      const ghosts = animate.mock.calls.filter(
        ([frames]) =>
          Array.isArray(frames) && frames.some((frame) => "transform" in frame),
      )
      expect(ghosts).toHaveLength(2)
      // Each one has its start: no keyframe left to the element's own place.
      for (const [frames] of ghosts) {
        expect((frames as Keyframe[]).length).toBe(2)
      }
    })

    it("flies nothing under reduced motion", async () => {
      withBoxes()
      vi.spyOn(window, "matchMedia").mockImplementation(
        (query) =>
          ({
            matches: query.includes("reduce"),
            media: query,
          }) as MediaQueryList,
      )
      const connection = fakeConnection(async () => {})
      await mount(connection)
      await act(async () => connection.emit(roomWith({ log: [...log, drew] })))
      expect(flights()).toHaveLength(0)
    })
  })
})
