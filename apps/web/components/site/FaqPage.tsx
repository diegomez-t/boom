import { useTranslations } from "next-intl"
import { InkPanel } from "@/components/ink/InkPanel"
import { type Faq, FaqList } from "./FaqList"
import styles from "./FaqPage.module.css"
import { ProfileShell } from "./ProfileShell"

type Category = { heading: string; items: Faq[] }

/** Every question about Boom, by theme. */
export function FaqPage() {
  const t = useTranslations("faq")
  const categories = t.raw("categories") as Record<string, Category>

  return (
    <ProfileShell>
      <InkPanel level="raised" className={styles.page}>
        <header>
          <h1 className={styles.title}>{t("title")}</h1>
          <p className={styles.intro}>{t("intro")}</p>
        </header>
        {Object.entries(categories).map(([id, { heading, items }]) => (
          <section key={id} id={id} className={styles.section}>
            <h2 className={styles.heading}>{heading}</h2>
            <FaqList items={items} />
          </section>
        ))}
      </InkPanel>
    </ProfileShell>
  )
}
