import styles from "./FaqList.module.css"

export type Faq = { q: string; a: string }

/** Questions that open on their answer, readable by crawlers when closed. */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className={styles.faq}>
      {items.map(({ q, a }) => (
        <details key={q} className={styles.item}>
          <summary className={styles.question}>{q}</summary>
          <p className={styles.answer}>{a}</p>
        </details>
      ))}
    </div>
  )
}
