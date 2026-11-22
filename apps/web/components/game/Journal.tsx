"use client"

import type { GameView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { type LogLine, logLine } from "@/lib/logText"
import styles from "./Journal.module.css"

/** Lines shown: the latest ones, oldest first. */
const LINES = 5

/** The card's name in its family's text colour, the rest in ink. */
function Sentence({ line }: { line: LogLine }) {
  const at = line.card ? line.text.indexOf(line.card) : -1
  if (!line.card || at === -1) return line.text
  return (
    <>
      {line.text.slice(0, at)}
      <span className={styles.card} data-family={line.family}>
        {line.card}
      </span>
      {line.text.slice(at + line.card.length)}
    </>
  )
}

/** The last moves of the game, in one sentence each. */
export function Journal({ view }: { view: GameView }) {
  const t = useTranslations()
  const entries = view.log.slice(-LINES)
  return (
    <div className={styles.journal} data-journal>
      <h2 className={styles.title}>{t("game.journal.title")}</h2>
      {entries.length === 0 ? (
        <p className={styles.empty}>{t("game.journal.empty")}</p>
      ) : (
        <ol className={styles.lines} role="log" aria-live="polite">
          {entries.map((entry) => (
            <li key={entry.seq} className={styles.line}>
              <Sentence line={logLine(entry, view, t)} />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
