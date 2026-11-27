"use client"

import { CAMELOTES, CARD_FAMILY, type CardKind } from "@boom/engine"
import { useTranslations } from "next-intl"
import { CardArt } from "@/components/cards/CardArt"
import { cardNameKey } from "@/lib/cards"
import styles from "./RuleCards.module.css"
import { useRichText } from "./richText"

/**
 * The cards of the rules, one entry each (the five Camelotes share one), in
 * the order of the rules; their texts are `rules.sections.cards.entries`.
 */
export const RULE_CARDS: { id: string; kinds: CardKind[] }[] = [
  { id: "mega-petard", kinds: ["mega-petard"] },
  { id: "coupe-meche", kinds: ["coupe-meche"] },
  { id: "patate-chaude", kinds: ["patate-chaude"] },
  { id: "colis-piege", kinds: ["colis-piege"] },
  { id: "planque", kinds: ["planque"] },
  { id: "longue-vue", kinds: ["longue-vue"] },
  { id: "main-habile", kinds: ["main-habile"] },
  { id: "grand-chambard", kinds: ["grand-chambard"] },
  { id: "fond-de-caisse", kinds: ["fond-de-caisse"] },
  { id: "tribut", kinds: ["tribut"] },
  { id: "contrordre", kinds: ["contrordre"] },
  { id: "camelotes", kinds: [...CAMELOTES] },
  { id: "fourre-tout", kinds: ["fourre-tout"] },
]

/** Every card with its small drawing, how many there are and what it does. */
export function RuleCards() {
  const t = useTranslations("rules")
  const tAll = useTranslations()
  const rich = useRichText("rules")

  return (
    <div className={styles.cards}>
      {RULE_CARDS.map(({ id, kinds }) => {
        const base = `sections.cards.entries.${id}`
        const [first] = kinds as [CardKind, ...CardKind[]]
        const group = kinds.length > 1
        const body = t.raw(`${base}.body`) as string[]
        return (
          <article
            key={id}
            id={`card-${id}`}
            className={styles.card}
            data-family={CARD_FAMILY[first]}
            data-kind={group ? undefined : first}
            data-group={group || undefined}
          >
            <div className={styles.drawings}>
              {kinds.map((kind) => (
                <figure key={kind} className={styles.drawing}>
                  <div className={styles.frame}>
                    <CardArt kind={kind} />
                  </div>
                  {group && (
                    <figcaption className={styles.caption}>
                      {tAll(cardNameKey(kind))}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
            <div className={styles.text}>
              <h3 className={styles.name}>
                {group ? rich(`${base}.name`) : tAll(cardNameKey(first))}
              </h3>
              <p className={styles.count}>{rich(`${base}.count`)}</p>
              {body.map((_, i) => (
                <p key={`${base}.body.${i}`}>{rich(`${base}.body.${i}`)}</p>
              ))}
            </div>
          </article>
        )
      })}
    </div>
  )
}
