import {
  type AvatarId,
  HUMAN_AVATAR_IDS,
  type HumanAvatarId,
} from "@boom/protocol"
import type { routing } from "@/i18n/routing"

export type Locale = (typeof routing.locales)[number]

export type AvatarEntry = {
  id: AvatarId
  name: Record<Locale, string>
  /** Public file name under /avatars; null for the bot, which has no face. */
  file: string | null
}

/** A drawn face, named « Visage n » in each language. */
const face = (id: HumanAvatarId, n: number): AvatarEntry => ({
  id,
  name: {
    fr: `Visage ${n}`,
    en: `Face ${n}`,
    es: `Cara ${n}`,
    it: `Volto ${n}`,
  },
  file: `${id}.svg`,
})

/** The faces are Notionists by Zoish, CC0 1.0, generated with DiceBear. */
export const AVATAR_CREDIT = {
  style: "Notionists",
  creator: "Zoish",
  licence: "CC0 1.0",
  licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  source: "https://heyzoish.gumroad.com/l/notionists",
} as const

export const AVATARS: AvatarEntry[] = [
  {
    id: "bot",
    name: { fr: "Bot", en: "Bot", es: "Bot", it: "Bot" },
    file: null,
  },
  ...HUMAN_AVATAR_IDS.map((id, i) => face(id, i + 1)),
]

/** Stable bucket (0..11) derived from a string. */
export function avatarHue(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return hash % 12
}
