"use client"

import { useFormatter, useMessages, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { InkPanel } from "@/components/ink/InkPanel"
import { LEGAL_UPDATED_AT } from "@/lib/site"
import { ProfileShell } from "./ProfileShell"
import styles from "./Prose.module.css"
import { type ProseNamespace, useRichText } from "./richText"

export type { ProseNamespace }

type Section = {
  heading: string
  body?: string[]
  items?: string[]
  steps?: string[]
  table?: { head: string[]; rows: string[][] }
  after?: string[]
}

type Page = { title: string; intro?: string; sections: Record<string, Section> }

/**
 * Renders a long-form page from its messages: sections of paragraphs, bullet
 * lists, numbered steps and tables. A section can also receive content that
 * does not fit in messages (`slots`, by section id), shown before its `after`
 * paragraphs.
 */
export function ProsePage({
  namespace,
  updated = true,
  slots = {},
}: {
  namespace: ProseNamespace
  /** Show the "last updated" line (legal pages). */
  updated?: boolean
  slots?: Record<string, ReactNode>
}) {
  const tSite = useTranslations("site")
  const format = useFormatter()
  const rich = useRichText(namespace)
  const page = (useMessages() as unknown as Record<ProseNamespace, Page>)[
    namespace
  ]

  const paragraphs = (base: string, lines: string[] | undefined) =>
    lines?.map((_, i) => <p key={`${base}.${i}`}>{rich(`${base}.${i}`)}</p>)

  return (
    <ProfileShell>
      <InkPanel level="raised" className={styles.page}>
        <article className={styles.article}>
          <header>
            <h1 className={styles.title}>{rich("title")}</h1>
            {updated && (
              <p className={styles.updated}>
                {tSite("prose.updated", {
                  date: format.dateTime(
                    new Date(`${LEGAL_UPDATED_AT}T00:00:00Z`),
                    { dateStyle: "long", timeZone: "UTC" },
                  ),
                })}
              </p>
            )}
            {page.intro && <p className={styles.intro}>{rich("intro")}</p>}
          </header>

          {Object.entries(page.sections).map(([id, section]) => {
            const base = `sections.${id}`
            return (
              <section key={id} id={id} className={styles.section}>
                <h2 className={styles.heading}>{rich(`${base}.heading`)}</h2>
                {paragraphs(`${base}.body`, section.body)}
                {section.items && (
                  <ul className={styles.list}>
                    {section.items.map((_, i) => (
                      <li key={i}>{rich(`${base}.items.${i}`)}</li>
                    ))}
                  </ul>
                )}
                {section.steps && (
                  <ol className={styles.list}>
                    {section.steps.map((_, i) => (
                      <li key={i}>{rich(`${base}.steps.${i}`)}</li>
                    ))}
                  </ol>
                )}
                {section.table && (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          {section.table.head.map((_, i) => (
                            <th key={i} scope="col">
                              {rich(`${base}.table.head.${i}`)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row, r) => (
                          <tr key={r}>
                            {row.map((_, c) => (
                              <td key={c}>
                                {rich(`${base}.table.rows.${r}.${c}`)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {slots[id]}
                {paragraphs(`${base}.after`, section.after)}
              </section>
            )
          })}
        </article>
      </InkPanel>
    </ProfileShell>
  )
}
