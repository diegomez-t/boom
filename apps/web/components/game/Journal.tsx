"use client"

import type { GameView } from "@boom/engine"
import { useTranslations } from "next-intl"
import { useId } from "react"
import { type LogLine, logLine } from "@/lib/logText"
import styles from "./Journal.module.css"

/** Lines shown: the latest ones, oldest first. */
const LINES = 5

/** The card's name in its family's text colour, the rest in ink. */
function Sentence({ line }: { line: LogLine }) {
  if (!line.parts) return line.text
  return (
    <>
      {line.parts.before}
      <span
        className={styles.card}
        data-family={line.family}
        data-kind={line.kind}
      >
        {line.parts.card}
      </span>
      {line.parts.after}
    </>
  )
}

/** The last moves of the game, in one sentence each. */
export function Journal({ view }: { view: GameView }) {
  const t = useTranslations()
  const titleId = useId()
  const entries = view.log.slice(-LINES)
  return (
    <div className={styles.journal} data-journal>
      <h2 id={titleId} className={styles.title}>
        {t("game.journal.title")}
      </h2>
      <div role="log" aria-live="polite" aria-labelledby={titleId}>
        {entries.length === 0 ? (
          <p className={styles.empty}>{t("game.journal.empty")}</p>
        ) : (
          <ol className={styles.lines}>
            {entries.map((entry) => (
              <li key={entry.seq} className={styles.line}>
                <Sentence line={logLine(entry, view, t)} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
