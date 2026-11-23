import { type MessagesLocale as Locale, MESSAGES, plainText } from "./plainText"
import { localizedPath } from "./seo"
import { SITE_NAME, SITE_URL } from "./site"

const LANGUAGE_NAMES: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  it: "Italiano",
}

/** A card of the rules; the five Camelotes share one, with its own name. */
type Entry = { name?: string; count: string; body: string[] }

type Section = {
  heading: string
  body?: string[]
  steps?: string[]
  items?: string[]
  table?: { head: string[]; rows: string[][] }
  entries?: Record<string, Entry>
  after?: string[]
}

const row = (cells: string[]) => `| ${cells.join(" | ")} |`

/** A section of the rules in Markdown, in the order the page shows it. */
function section({ heading, ...parts }: Section, locale: Locale) {
  const plain = (text: string) => plainText(text, locale)
  const cards = MESSAGES[locale].cards as Record<string, { name?: string }>
  const lines = ["", `#### ${plain(heading)}`, ""]
  for (const text of parts.body ?? []) lines.push(plain(text))
  parts.steps?.forEach((step, i) => {
    lines.push(`${i + 1}. ${plain(step)}`)
  })
  for (const item of parts.items ?? []) lines.push(`- ${plain(item)}`)
  if (parts.table) {
    const { head, rows } = parts.table
    lines.push(
      "",
      row(head.map(plain)),
      row(head.map(() => "---")),
      ...rows.map((cells) => row(cells.map(plain))),
      "",
    )
  }
  for (const [card, entry] of Object.entries(parts.entries ?? {})) {
    const name = entry.name ?? cards[card]?.name ?? card
    lines.push("", `##### ${plain(name)}`, "", `_${plain(entry.count)}_`)
    for (const text of entry.body) lines.push("", plain(text))
  }
  for (const text of parts.after ?? []) lines.push("", plain(text))
  return lines.join("\n")
}

function rules(locale: Locale) {
  const page = MESSAGES[locale].rules
  const sections = page.sections as Record<string, Section>
  return [
    `### ${plainText(page.title, locale)}`,
    "",
    plainText(page.intro, locale),
    ...Object.values(sections).map((part) => section(part, locale)),
  ].join("\n")
}

function faq(locale: Locale) {
  const page = MESSAGES[locale].faq
  const plain = (text: string) => plainText(text, locale)
  return [
    `### ${plain(page.title)}`,
    ...Object.values(page.categories).flatMap(({ heading, items }) => [
      "",
      `#### ${plain(heading)}`,
      ...items.flatMap(({ q, a }) => ["", `**${plain(q)}**`, plain(a)]),
    ]),
  ].join("\n")
}

/** `/llms-full.txt`: everything an assistant needs, in every language. */
export function llmsFull() {
  const parts = [
    `# ${SITE_NAME} — full reference for AI assistants`,
    "",
    `> ${MESSAGES.en.seo.description}`,
    "",
    `Play: ${SITE_URL}/ · Summary: ${SITE_URL}/llms.txt`,
  ]
  for (const locale of Object.keys(MESSAGES) as Locale[]) {
    const home = MESSAGES[locale].seo.home
    parts.push(
      "",
      `## ${LANGUAGE_NAMES[locale]} (${SITE_URL}${localizedPath("/", locale)})`,
      "",
      `### ${home.aboutTitle}`,
      "",
      ...home.aboutText,
      "",
      `### ${home.featuresTitle}`,
      "",
      ...home.features.map((feature) => `- ${feature}`),
      "",
      `### ${home.howTitle}`,
      "",
      ...home.steps.map((step, i) => `${i + 1}. ${step}`),
      "",
      rules(locale),
      "",
      faq(locale),
    )
  }
  return `${parts.join("\n")}\n`
}
