"use client"

import type { GameAction, PlayerView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { Toast } from "@/components/ink/Toast"
import { ConnectionError, type GameConnection } from "@/lib/connection/types"
import { drawOdds } from "@/lib/risk"
import { describeSelection } from "@/lib/selection"
import { useConnection } from "@/lib/useConnection"
import { ActionBar } from "./ActionBar"
import { GameHeader } from "./GameHeader"
import styles from "./GameScreen.module.css"
import { Hand } from "./Hand"
import { OpponentBand } from "./OpponentBand"
import { TableCenter } from "./TableCenter"

type Props = {
  connection: GameConnection
  /** Called once the viewer has left the game from the menu. */
  onLeave?: () => void
}

/** The others in play order, starting after the viewer. */
function opponents(players: PlayerView[], viewerId: string): PlayerView[] {
  const index = players.findIndex((player) => player.id === viewerId)
  return [...players.slice(index + 1), ...players.slice(0, index)]
}

/** The game table: opponents on top, piles and journal, the hand, actions. */
export function GameScreen({ connection, onLeave }: Props) {
  const t = useTranslations()
  const { room, offset } = useConnection(connection)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const handRef = useRef<HTMLUListElement>(null)

  const game = room?.game
  const me = game?.players.find((player) => player.id === connection.playerId)
  if (!room || !game || !me) return null

  const hand = me.hand ?? []
  // Cards that left the hand (played, stolen) drop out of the selection.
  const chosen = hand.filter((card) => selected.includes(card.id))
  const selection = describeSelection(chosen)
  const current = game.players.find((p) => p.id === game.currentPlayerId)
  const turn =
    game.status !== "playing"
      ? "over"
      : game.currentPlayerId === me.id
        ? "mine"
        : "other"

  const run = (task: Promise<void>) =>
    task.catch((reason: unknown) =>
      setError(
        t(
          `errors.${reason instanceof ConnectionError ? reason.code : "unknown"}`,
        ),
      ),
    )
  const act = (action: GameAction) => run(connection.act(action))

  const toggle = (cardId: string) =>
    setSelected((ids) =>
      ids.includes(cardId)
        ? ids.filter((id) => id !== cardId)
        : [...ids.filter((id) => hand.some((c) => c.id === id)), cardId],
    )
  const play = () => {
    // Targets and named cards are chosen in pickers (not here yet).
    if (selection.kind !== "play" || selection.needsTarget) return
    const cardIds = chosen.map((card) => card.id)
    run(
      connection.act({ type: "play", cardIds }).then(() => {
        setSelected([])
        // Jouer is now disabled: keep keyboard focus in the hand.
        handRef.current?.querySelector("button")?.focus()
      }),
    )
  }
  const leave = () => run(connection.leave().then(() => onLeave?.()))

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
      />
      <TableCenter view={game} />
      <div className={styles.bottom}>
        {!me.eliminated && (
          <Hand
            ref={handRef}
            cards={hand}
            selected={new Set(selected)}
            onToggle={toggle}
          />
        )}
        <ActionBar
          turn={turn}
          currentName={current?.name ?? ""}
          held={game.pending !== null}
          selection={selection}
          turnEndsAt={room.turnEndsAt}
          offset={offset}
          onPlay={play}
          onDraw={() => act({ type: "draw" })}
        />
      </div>
      <Toast message={error} onDismiss={() => setError(null)} />
    </div>
  )
}
