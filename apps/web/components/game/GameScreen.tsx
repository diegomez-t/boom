"use client"

import {
  type CardKind,
  DEFUSE_FALLBACK_MS,
  type GameAction,
  type GameView,
  type PlayerView,
} from "@boom/engine"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { Toast } from "@/components/ink/Toast"
import { ConnectionError, type GameConnection } from "@/lib/connection/types"
import { loadShowJournal, saveShowJournal } from "@/lib/journalPref"
import { pendingHint } from "@/lib/pendingHint"
import { drawOdds } from "@/lib/risk"
import { describeSelection, nextSelection } from "@/lib/selection"
import { useConnection } from "@/lib/useConnection"
import { useInFlight } from "@/lib/useInFlight"
import { useLogBursts } from "@/lib/useLogBursts"
import { ActionBar } from "./ActionBar"
import { CardFlights } from "./CardFlights"
import { CounterBanner } from "./CounterBanner"
import { DefuseDialog } from "./DefuseDialog"
import { GameHeader } from "./GameHeader"
import { GameOverDialog } from "./GameOverDialog"
import styles from "./GameScreen.module.css"
import { Hand } from "./Hand"
import { NamePicker } from "./NamePicker"
import { OpponentBand } from "./OpponentBand"
import { OutPanel } from "./OutPanel"
import { PeekStrip } from "./PeekStrip"
import { ReorderDialog } from "./ReorderDialog"
import { TableCenter } from "./TableCenter"
import { TargetPicker } from "./TargetPicker"
import { TributePicker } from "./TributePicker"

type Props = {
  connection: GameConnection
  /** Called once the viewer has left the game from the menu. */
  onLeave?: () => void
  /** Solo only: once I am out, a new game with the same table. */
  onPlayAgain?: (game: GameView) => void
  /** Online: a refusal says the game or my seat in it is gone. */
  onGone?: (code: GoneCode) => void
}

type GoneCode = "not-in-game" | "game-not-found"
const isGone = (code: string): code is GoneCode =>
  code === "not-in-game" || code === "game-not-found"

/** After Jouer: the target to choose, then (Brelan) the card to ask for. */
type Picking = { step: "target" } | { step: "name"; targetId: string } | null

/** The others in play order, starting after the viewer. */
function opponents(players: PlayerView[], viewerId: string): PlayerView[] {
  const index = players.findIndex((player) => player.id === viewerId)
  return [...players.slice(index + 1), ...players.slice(0, index)]
}

/** The game table: opponents on top, piles and journal, the hand, actions. */
export function GameScreen({
  connection,
  onLeave,
  onPlayAgain,
  onGone,
}: Props) {
  const t = useTranslations()
  const { room, offset } = useConnection(connection)
  const [selected, setSelected] = useState<string[]>([])
  const [picking, setPicking] = useState<Picking>(null)
  // Read once mounted: the server render has no storage.
  const [showJournal, setShowJournal] = useState(false)
  useEffect(() => setShowJournal(loadShowJournal()), [])
  const toggleJournal = () => {
    saveShowJournal(!showJournal)
    setShowJournal(!showJournal)
  }
  // A refusal, with the dialog open when the action was sent: it shows in
  // that dialog (a toast would sit behind it), or in the toast without one.
  const [error, setError] = useState<{
    text: string
    dialog: string | null
  } | null>(null)
  const { busy, start } = useInFlight(room)
  const handRef = useRef<HTMLUListElement>(null)
  // The hand and pending action when an action was sent: once the screen
  // shows something else, it went through and focus moves into the hand
  // (the button or dialog used may be disabled or gone by then).
  const focusAfter = useRef<string | null>(null)

  const game = room?.game
  const bursts = useLogBursts(game)
  const me = game?.players.find((player) => player.id === connection.playerId)
  const hand = me?.hand ?? []
  const scene = `${hand.map((card) => card.id).join()}|${game?.pending?.type}`

  useEffect(() => {
    if (focusAfter.current === null || focusAfter.current === scene) return
    focusAfter.current = null
    handRef.current?.querySelector("button")?.focus()
  }, [scene])

  if (!room || !game || !me) return null

  // Cards that left the hand (played, stolen) drop out of the selection.
  const chosen = hand.filter((card) => selected.includes(card.id))
  const selection = describeSelection(chosen)
  const current = game.players.find((p) => p.id === game.currentPlayerId)
  const pending = game.pending
  const turn =
    game.status !== "playing"
      ? "over"
      : game.currentPlayerId === me.id
        ? "mine"
        : "other"
  // A picker closes for good once the play is no longer possible.
  const canPick = turn === "mine" && !pending && selection.kind === "play"
  if (picking && !canPick) setPicking(null)
  const nameOf = (id: string) =>
    game.players.find((p) => p.id === id)?.name ?? ""
  // The modal dialog open, if any.
  const dialog =
    game.status === "finished"
      ? "over"
      : pending?.type === "tribute" && pending.from === me.id
        ? `tribute:${pending.endsAt}`
        : pending?.type === "defuse" && pending.playerId === me.id
          ? `defuse:${pending.endsAt}`
          : pending?.type === "reorder" && pending.playerId === me.id
            ? "reorder"
            : null
  const shownError = error?.dialog === dialog ? error.text : null

  const fail = (reason: unknown) => {
    if (onGone && reason instanceof ConnectionError && isGone(reason.code)) {
      return onGone(reason.code)
    }
    setError({
      text: t(
        `errors.${reason instanceof ConnectionError ? reason.code : "unknown"}`,
      ),
      dialog,
    })
  }
  /** Sends an action, unless one is still in flight. */
  const act = (action: GameAction, done?: () => void) => {
    const task = start(() => connection.act(action))
    if (!task) return
    setError(null)
    focusAfter.current = scene
    task.then(done, (reason: unknown) => {
      focusAfter.current = null
      fail(reason)
    })
  }

  // Free to play or draw now: my turn, nothing pending, nothing in flight.
  const free = turn === "mine" && !pending && !busy
  // A second tap on a chosen card plays the selection when it can be played.
  const toggle = (cardId: string) => {
    if (free && selection.kind === "play" && selected.includes(cardId)) {
      play()
      return
    }
    setSelected((ids) => nextSelection(hand, ids, cardId))
  }
  const send = (choice: { targetId?: string; named?: CardKind } = {}) => {
    setPicking(null)
    const cardIds = chosen.map((card) => card.id)
    act({ type: "play", cardIds, ...choice }, () => setSelected([]))
  }
  function play() {
    if (selection.kind !== "play") return
    if (selection.needsTarget) setPicking({ step: "target" })
    else send()
  }
  const pickTarget = (targetId: string) => {
    if (selection.kind === "play" && selection.needsName) {
      setPicking({ step: "name", targetId })
    } else send({ targetId })
  }
  const leave = () =>
    connection
      .leave()
      .then(() => onLeave?.())
      .catch(fail)

  return (
    <div className={styles.screen}>
      <h1 className="visually-hidden">{t("game.heading")}</h1>
      <GameHeader
        odds={drawOdds(game)}
        showReserve={game.settings.showReserveCount}
        showJournal={showJournal}
        onToggleJournal={toggleJournal}
        onLeave={leave}
      />
      <OpponentBand
        players={opponents(game.players, me.id)}
        currentPlayerId={
          game.status === "playing" ? game.currentPlayerId : null
        }
        turnsOwed={game.turnsOwed}
        hostId={game.hostId}
        explosions={bursts.explosions}
      />
      <TableCenter
        view={game}
        onDraw={free ? () => act({ type: "draw" }) : undefined}
        showJournal={showJournal}
      />
      {game.peek &&
        !(pending?.type === "reorder" && pending.playerId === me.id) && (
          <PeekStrip cards={game.peek} />
        )}
      <div className={styles.bottom}>
        <CounterBanner
          pending={pending?.type === "counter-window" ? pending : null}
          view={game}
          offset={offset}
          busy={busy}
          onCounter={(cardId) => act({ type: "counter", cardId })}
          onPass={() => act({ type: "pass" })}
          stamp={bursts.stamp}
        />
        {me.eliminated ? (
          <OutPanel
            playerId={me.id}
            burst={bursts.explosions[me.id]}
            onReplay={onPlayAgain && (() => onPlayAgain(game))}
            onHome={leave}
          />
        ) : (
          <Hand
            ref={handRef}
            playerId={me.id}
            cards={hand}
            selected={new Set(selected)}
            onToggle={toggle}
          />
        )}
        <ActionBar
          turn={turn}
          currentName={current?.name ?? ""}
          turnsOwed={game.turnsOwed}
          out={me.eliminated}
          held={pending !== null}
          busy={busy}
          heldHint={pendingHint(game, t)}
          selection={selection}
          turnEndsAt={room.turnEndsAt}
          offset={offset}
          onPlay={play}
          onDraw={() => act({ type: "draw" })}
        />
      </div>

      {canPick && picking?.step === "target" && (
        <TargetPicker
          players={game.players}
          viewerId={me.id}
          onPick={pickTarget}
          onCancel={() => setPicking(null)}
        />
      )}
      {canPick && picking?.step === "name" && (
        <NamePicker
          onPick={(named) => send({ targetId: picking.targetId, named })}
          onCancel={() => setPicking(null)}
        />
      )}
      {pending?.type === "tribute" && pending.from === me.id && (
        <TributePicker
          key={pending.endsAt}
          hand={hand}
          to={nameOf(pending.to)}
          endsAt={pending.endsAt}
          offset={offset}
          busy={busy}
          error={shownError}
          onGive={(cardId) => act({ type: "give", cardId })}
        />
      )}
      {pending?.type === "defuse" && pending.playerId === me.id && (
        <DefuseDialog
          key={pending.endsAt}
          reserveCount={game.reserveCount}
          endsAt={pending.endsAt}
          totalMs={
            game.settings.turnDuration > 0
              ? game.settings.turnDuration * 1000
              : DEFUSE_FALLBACK_MS
          }
          offset={offset}
          busy={busy}
          error={shownError}
          onPlace={(position) => act({ type: "place", position })}
        />
      )}
      {pending?.type === "reorder" && pending.playerId === me.id && (
        <ReorderDialog
          cards={game.peek ?? []}
          busy={busy}
          error={shownError}
          onReorder={(order) => act({ type: "reorder", order })}
        />
      )}
      {game.status === "finished" && (
        <GameOverDialog
          view={game}
          canReplay={game.hostId === me.id}
          busy={busy}
          error={shownError}
          onReplay={() => start(() => connection.replay())?.catch(fail)}
          onHome={leave}
        />
      )}
      <CardFlights game={game} />
      <Toast
        message={dialog === null ? shownError : null}
        onDismiss={() => setError(null)}
      />
    </div>
  )
}
