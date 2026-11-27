import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import { COPYRIGHT_YEAR, EDITOR, EDITOR_LINKS, SITE_NAME } from "@/lib/site"
import styles from "./Footer.module.css"

const PAGES = [
  { href: "/rules", key: "rules" },
  { href: "/faq", key: "faq" },
  { href: "/about", key: "about" },
  { href: "/legal", key: "legal" },
  { href: "/privacy", key: "privacy" },
  { href: "/terms", key: "terms" },
] as const

/** Site footer: the information pages, who made the site, the copyright. */
export function Footer() {
  const t = useTranslations("site.footer")

  return (
    <footer className={styles.footer}>
      <nav aria-label={t("label")} className={styles.nav}>
        {PAGES.map(({ href, key }) => (
          <Link key={href} className={styles.link} href={href}>
            {t(key)}
          </Link>
        ))}
      </nav>
      <p className={styles.credit}>
        {t("developedBy")}{" "}
        <a
          className={styles.link}
          href={EDITOR_LINKS.website.href}
          target="_blank"
          rel="noopener"
        >
          {EDITOR}
        </a>
        {[EDITOR_LINKS.github, EDITOR_LINKS.linkedin].map(({ label, href }) => (
          <span key={href} className={styles.social}>
            <a
              className={styles.link}
              href={href}
              target="_blank"
              rel="noopener"
            >
              {label}
            </a>
          </span>
        ))}
      </p>
      <p className={styles.copyright}>
        {t("copyright", { year: COPYRIGHT_YEAR, site: SITE_NAME })}
      </p>
    </footer>
  )
}
