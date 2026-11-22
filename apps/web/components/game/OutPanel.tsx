import { useTranslations } from "next-intl"
import { InkButton } from "@/components/ink/InkButton"
import { Explosion } from "./Explosion"
import styles from "./OutPanel.module.css"

type Props = {
  /** Mine: cards still fly to and from `player:<id>` (my last ones). */
  playerId: string
  /** The journal entry of my explosion, seen happening. */
  burst?: number
  /** Solo only: a new game at the same table. */
  onReplay?: () => void
  onHome: () => void
}

/** Where my hand was, once I am out: says so, and what I can do next. */
export function OutPanel({ playerId, burst, onReplay, onHome }: Props) {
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
      <div className={styles.actions}>
        {onReplay && (
          <InkButton variant="primary" onClick={onReplay}>
            {t("replay")}
          </InkButton>
        )}
        <InkButton onClick={onHome}>{t("home")}</InkButton>
      </div>
    </section>
  )
}
