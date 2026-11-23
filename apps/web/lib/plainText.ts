import en from "@/messages/en.json"
import es from "@/messages/es.json"
import fr from "@/messages/fr.json"
import it from "@/messages/it.json"
import {
  CONTACT_EMAIL,
  EDITOR,
  EDITOR_LINKS,
  HOST,
  MINIMUM_AGE,
  SITE_NAME,
  SITE_URL,
} from "./site"

/** Every messages file, for text built outside React (llms.txt, JSON-LD). */
export const MESSAGES = { fr, en, es, it }

export type MessagesLocale = keyof typeof MESSAGES

/**
 * A message as plain text: the facts of `lib/site.ts` filled in, emphasis
 * and link tags dropped (their text kept), self-filled tags such as
 * `<contact></contact>` replaced by what they show on the page.
 */
export function plainText(message: string, locale: MessagesLocale) {
  const site = MESSAGES[locale].site
  const values: Record<string, string | number> = {
    site: SITE_NAME,
    url: SITE_URL,
    editor: EDITOR,
    host: HOST.name,
    location: site.host.location,
    phone: site.host.phone,
    region: site.host.region,
    age: MINIMUM_AGE,
  }
  const filled: Record<string, string> = {
    website: EDITOR_LINKS.website.label,
    github: EDITOR_LINKS.github.label,
    linkedin: EDITOR_LINKS.linkedin.label,
  }
  return message
    .replace(/<(contact\w*)><\/\1>/g, CONTACT_EMAIL || site.prose.contactSoon)
    .replace(/<(\w+)><\/\1>/g, (match, tag: string) => filled[tag] ?? match)
    .replace(/<\/?\w+>/g, "")
    .replace(/\{(\w+)\}/g, (match, key: string) =>
      key in values ? String(values[key]) : match,
    )
}
