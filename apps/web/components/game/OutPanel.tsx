import { useTranslations } from "next-intl"
import { Explosion } from "./Explosion"
import styles from "./OutPanel.module.css"

type Props = {
  /** Mine: cards still fly to and from `player:<id>` (my last ones). */
  playerId: string
  /** The journal entry of my explosion, seen happening. */
  burst?: number
}

/** Where my hand was, once I am out: says so for the rest of the game. */
export function OutPanel({ playerId, burst }: Props) {
  const t = useTranslations("game.out")
  return (
    <section
      className={styles.panel}
      aria-label={t("label")}
      data-anchor={`player:${playerId}`}
    >
      {burst !== undefined && <Explosion key={burst} />}
      <p className={styles.title}>{t("title")}</p>
      <p className={styles.line}>{t("line")}</p>
    </section>
  )
}
