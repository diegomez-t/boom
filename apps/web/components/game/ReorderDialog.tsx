"use client"

import type { CardView } from "@boom/engine"
import { ArrowDown, ArrowUp } from "@getpapillon/papicons"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { PlayingCard } from "@/components/cards/PlayingCard"
import { InkButton } from "@/components/ink/InkButton"
import { InkDialog } from "@/components/ink/InkDialog"
import { cardNameKey } from "@/lib/cards"
import styles from "./ReorderDialog.module.css"

type Props = {
  /** The cards seen with Main Habile, top of the Réserve first. */
  cards: CardView[]
  /** An action is in flight: buttons wait for it. */
  busy?: boolean
  /** Card ids, top to bottom. */
  onReorder: (order: string[]) => void
  /** A refusal of my last action, shown in the dialog. */
  error?: string | null
}

type Direction = "up" | "down"

/**
 * Main Habile: I put the top of the Réserve back in the order I want, with
 * « monter / descendre » buttons (keyboard and touch, no drag and drop).
 */
export function ReorderDialog({
  cards,
  busy = false,
  error = null,
  onReorder,
}: Props) {
  const t = useTranslations()
  const [order, setOrder] = useState(() => cards.map((c) => c.id))
  const [refocus, setRefocus] = useState<{ id: string; dir: Direction }>()
  const list = useRef<HTMLOListElement>(null)
  const byId = new Map(cards.map((c) => [c.id, c]))
  const rows = order.flatMap((id) => byId.get(id) ?? [])

  // A card moved to an end loses the button just pressed: focus the other.
  useEffect(() => {
    if (!refocus) return
    list.current
      ?.querySelector<HTMLButtonElement>(
        `[data-row="${refocus.id}"] [data-dir="${refocus.dir}"]`,
      )
      ?.focus()
  }, [refocus])

  const move = (index: number, dir: Direction) => {
    const to = dir === "up" ? index - 1 : index + 1
    const next = [...order]
    const [id] = next.splice(index, 1)
    if (id === undefined) return
    next.splice(to, 0, id)
    setOrder(next)
    const atEnd = to === 0 || to === next.length - 1
    if (atEnd) setRefocus({ id, dir: to === 0 ? "down" : "up" })
  }

  return (
    <InkDialog
      open
      onClose={() => {}}
      title={t("game.reorder.title")}
      dismissible={false}
      error={error}
    >
      <p className={styles.hint}>{t("game.reorder.hint")}</p>
      <ol ref={list} className={styles.rows}>
        {rows.map((card, index) => {
          const name = t(cardNameKey(card.kind))
          return (
            <li key={card.id} className={styles.row} data-row={card.id}>
              <span className={styles.rank}>
                {index + 1}
                {index === 0 && (
                  <span className={styles.top}>{t("game.reorder.top")}</span>
                )}
              </span>
              <span className={styles.card} aria-hidden="true">
                <PlayingCard card={card} size="sm" />
              </span>
              <span className={styles.name}>{name}</span>
              <span className={styles.moves}>
                <InkButton
                  variant="ghost"
                  data-dir="up"
                  aria-label={t("game.reorder.up", { card: name })}
                  disabled={index === 0}
                  onClick={() => move(index, "up")}
                  icon={<ArrowUp size={20} color="currentColor" />}
                />
                <InkButton
                  variant="ghost"
                  data-dir="down"
                  aria-label={t("game.reorder.down", { card: name })}
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, "down")}
                  icon={<ArrowDown size={20} color="currentColor" />}
                />
              </span>
            </li>
          )
        })}
      </ol>
      <div className={styles.actions}>
        <InkButton
          variant="primary"
          disabled={busy}
          onClick={() => onReorder(order)}
        >
          {t("game.reorder.confirm")}
        </InkButton>
      </div>
    </InkDialog>
  )
}
