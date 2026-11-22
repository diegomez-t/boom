import { useTranslations } from "next-intl"
import { InkPanel } from "@/components/ink/InkPanel"
import { type Faq, FaqList } from "@/components/site/FaqList"
import { Link } from "@/i18n/navigation"
import styles from "./HomeAbout.module.css"

/**
 * What the game is, why play it, how to play and a short FAQ: real text for
 * search engines and AI assistants (also published as FAQPage / HowTo
 * structured data, see lib/seo.ts), under the home card.
 */
export function HomeAbout() {
  const t = useTranslations("seo.home")

  return (
    <InkPanel className={styles.panel}>
      <section className={styles.section} aria-labelledby="about">
        <h2 id="about" className={styles.heading}>
          {t("aboutTitle")}
        </h2>
        {(t.raw("aboutText") as string[]).map((text) => (
          <p key={text}>{text}</p>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="features">
        <h2 id="features" className={styles.heading}>
          {t("featuresTitle")}
        </h2>
        <ul className={styles.list}>
          {(t.raw("features") as string[]).map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="how">
        <h2 id="how" className={styles.heading}>
          {t("howTitle")}
        </h2>
        <ol className={styles.list}>
          {(t.raw("steps") as string[]).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>
          <Link className={styles.link} href="/rules">
            {t("rulesLink")}
          </Link>
        </p>
      </section>

      <section className={styles.section} aria-labelledby="faq">
        <h2 id="faq" className={`${styles.heading} ${styles.unruled}`}>
          {t("faqTitle")}
        </h2>
        <FaqList items={t.raw("faq") as Faq[]} />
        <p>
          <Link className={styles.link} href="/faq">
            {t("faqLink")}
          </Link>
        </p>
      </section>
    </InkPanel>
  )
}
