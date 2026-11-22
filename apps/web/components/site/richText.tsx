import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { Link } from "@/i18n/navigation"
import { AVATAR_CREDIT } from "@/lib/avatars"
import {
  CONTACT_EMAIL,
  CREDITS,
  EDITOR,
  EDITOR_LINKS,
  HOST,
  MINIMUM_AGE,
  mailto,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site"
import styles from "./Prose.module.css"

/** The long-form pages, each a namespace of the messages files. */
export type ProseNamespace = "legal" | "privacy" | "terms" | "about" | "rules"

/** The contact address as a link, or a placeholder until it is set. */
function Contact({ subject }: { subject: string }) {
  const t = useTranslations("site.prose")
  if (!CONTACT_EMAIL)
    return <span className={styles.muted}>{t("contactSoon")}</span>
  return (
    <a className={styles.link} href={mailto(subject)}>
      {CONTACT_EMAIL}
    </a>
  )
}

const external = (href: string) => (chunks: ReactNode) => (
  <a className={styles.link} href={href} target="_blank" rel="noopener">
    {chunks}
  </a>
)

const internal = (href: string) => (chunks: ReactNode) => (
  <Link className={styles.link} href={href}>
    {chunks}
  </Link>
)

/**
 * Renders a message of a long-form page: the facts of `lib/site.ts` as
 * values, and tags for emphasis, links and the contact address.
 */
export function useRichText(namespace: ProseNamespace) {
  const t = useTranslations(namespace)
  const tSite = useTranslations("site")
  const tAbout = useTranslations("about")

  return (key: string) =>
    t.rich(key, {
      site: SITE_NAME,
      url: SITE_URL,
      editor: EDITOR,
      host: HOST.name,
      location: tSite("host.location"),
      phone: tSite("host.phone"),
      region: tSite("host.region"),
      age: MINIMUM_AGE,
      b: (chunks) => <strong>{chunks}</strong>,
      code: (chunks) => <code className={styles.code}>{chunks}</code>,
      legal: internal("/legal"),
      privacy: internal("/privacy"),
      terms: internal("/terms"),
      about: internal("/about"),
      credits: internal("/about#credits"),
      rules: internal("/rules"),
      faq: internal("/faq"),
      solo: internal("/solo"),
      lobby: internal("/lobby"),
      hostLink: external(HOST.url),
      hostPrivacy: external(HOST.privacy),
      cnil: external(CREDITS.cnil),
      dicebear: external(CREDITS.dicebear),
      avatarsLicence: () =>
        external(AVATAR_CREDIT.licenceUrl)(tAbout("credits.avatarsLicence")),
      papicons: external(CREDITS.papicons),
      imFell: external(CREDITS.imFell),
      ofl: external(CREDITS.ofl),
      website: () =>
        external(EDITOR_LINKS.website.href)(EDITOR_LINKS.website.label),
      github: () =>
        external(EDITOR_LINKS.github.href)(EDITOR_LINKS.github.label),
      linkedin: () =>
        external(EDITOR_LINKS.linkedin.href)(EDITOR_LINKS.linkedin.label),
      contact: () => <Contact subject={tSite("prose.mail.contact")} />,
      contactPrivacy: () => <Contact subject={tSite("prose.mail.privacy")} />,
      contactReport: () => <Contact subject={tSite("prose.mail.report")} />,
      contactFeedback: () => <Contact subject={tSite("prose.mail.feedback")} />,
    })
}
