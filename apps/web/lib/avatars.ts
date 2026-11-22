import type { AvatarId } from "@boom/protocol"
import type { routing } from "@/i18n/routing"

export type Locale = (typeof routing.locales)[number]

export type AvatarEntry = {
  id: AvatarId
  name: Record<Locale, string>
  /** Public file name under /avatars, or null while no face is drawn (plan 4). */
  file: string | null
}

const entry = (id: AvatarId, name: string): AvatarEntry => ({
  id,
  name: { fr: name, en: name, es: name, it: name },
  file: null,
})

export const AVATARS: AvatarEntry[] = [
  entry("bot", "Bot"),
  entry("face-01", "Visage 1"),
  entry("face-02", "Visage 2"),
  entry("face-03", "Visage 3"),
  entry("face-04", "Visage 4"),
  entry("face-05", "Visage 5"),
  entry("face-06", "Visage 6"),
  entry("face-07", "Visage 7"),
  entry("face-08", "Visage 8"),
  entry("face-09", "Visage 9"),
  entry("face-10", "Visage 10"),
  entry("face-11", "Visage 11"),
  entry("face-12", "Visage 12"),
]

/** Stable bucket (0..11) derived from a string. */
export function avatarHue(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return hash % 12
}
