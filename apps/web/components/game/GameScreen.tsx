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
import { pendingHint } from "@/lib/pendingHint"
import { drawOdds } from "@/lib/risk"
import { describeSelection } from "@/lib/selection"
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
}

/** After Jouer: the target to choose, then (Brelan) the card to ask for. */
type Picking = { step: "target" } | { step: "name"; targetId: string } | null

/** The others in play order, starting after the viewer. */
function opponents(players: PlayerView[], viewerId: string): PlayerView[] {
  const index = players.findIndex((player) => player.id === viewerId)
  return [...players.slice(index + 1), ...players.slice(0, index)]
}

/** The game table: opponents on top, piles and journal, the hand, actions. */
export function GameScreen({ connection, onLeave, onPlayAgain }: Props) {
  const t = useTranslations()
  const { room, offset } = useConnection(connection)
  const [selected, setSelected] = useState<string[]>([])
  const [picking, setPicking] = useState<Picking>(null)
  const [error, setError] = useState<string | null>(null)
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

  const fail = (reason: unknown) =>
    setError(
      t(
        `errors.${reason instanceof ConnectionError ? reason.code : "unknown"}`,
      ),
    )
  /** Sends an action, unless one is still in flight. */
  const act = (action: GameAction, done?: () => void) => {
    const task = start(() => connection.act(action))
    if (!task) return
    focusAfter.current = scene
    task.then(done, (reason: unknown) => {
      focusAfter.current = null
      fail(reason)
    })
  }

  const toggle = (cardId: string) =>
    setSelected((ids) =>
      ids.includes(cardId)
        ? ids.filter((id) => id !== cardId)
        : [...ids.filter((id) => hand.some((c) => c.id === id)), cardId],
    )
  const send = (choice: { targetId?: string; named?: CardKind } = {}) => {
    setPicking(null)
    const cardIds = chosen.map((card) => card.id)
    act({ type: "play", cardIds, ...choice }, () => setSelected([]))
  }
  const play = () => {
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
      <GameHeader odds={drawOdds(game)} onLeave={leave} />
      <OpponentBand
        players={opponents(game.players, me.id)}
        currentPlayerId={
          game.status === "playing" ? game.currentPlayerId : null
        }
        turnsOwed={game.turnsOwed}
        hostId={game.hostId}
        explosions={bursts.explosions}
      />
      <TableCenter view={game} />
      {game.peek &&
        !(pending?.type === "reorder" && pending.playerId === me.id) && (
          <PeekStrip cards={game.peek} />
        )}
      <div className={styles.bottom}>
        {pending?.type === "counter-window" && (
          <CounterBanner
            pending={pending}
            view={game}
            offset={offset}
            busy={busy}
            onCounter={(cardId) => act({ type: "counter", cardId })}
            onPass={() => act({ type: "pass" })}
            stamp={bursts.stamp}
          />
        )}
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
          onPlace={(position) => act({ type: "place", position })}
        />
      )}
      {pending?.type === "reorder" && pending.playerId === me.id && (
        <ReorderDialog
          cards={game.peek ?? []}
          busy={busy}
          onReorder={(order) => act({ type: "reorder", order })}
        />
      )}
      {game.status === "finished" && (
        <GameOverDialog
          view={game}
          canReplay={game.hostId === me.id}
          busy={busy}
          onReplay={() => start(() => connection.replay())?.catch(fail)}
          onHome={leave}
        />
      )}
      <CardFlights game={game} />
      <Toast message={error} onDismiss={() => setError(null)} />
    </div>
  )
}
