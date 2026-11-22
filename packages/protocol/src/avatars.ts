// Human avatars are the faces drawn by the web app (plan 4).
export const AVATAR_IDS = [
  "bot",
  "face-01",
  "face-02",
  "face-03",
  "face-04",
  "face-05",
  "face-06",
  "face-07",
  "face-08",
  "face-09",
  "face-10",
  "face-11",
  "face-12",
] as const

export type AvatarId = (typeof AVATAR_IDS)[number]

export const HUMAN_AVATAR_IDS = AVATAR_IDS.filter(
  (id): id is Exclude<AvatarId, "bot"> => id !== "bot",
)

export type HumanAvatarId = (typeof HUMAN_AVATAR_IDS)[number]

/**
 * A random face no one in `taken` has (any face once they are all taken).
 * Bots get one when they join; so do profiles whose avatar no longer exists.
 */
export function randomAvatar(
  taken: readonly string[] = [],
  random: () => number = Math.random,
): HumanAvatarId {
  const free = HUMAN_AVATAR_IDS.filter((id) => !taken.includes(id))
  const pool = free.length > 0 ? free : HUMAN_AVATAR_IDS
  return pool[Math.floor(random() * pool.length)] ?? HUMAN_AVATAR_IDS[0]
}

// Up to 9 bots fit next to one human in a 10-player game.
export const BOT_NAMES = [
  "Fusée",
  "Comète",
  "Bengale",
  "Pivoine",
  "Chandelle",
  "Étincelle",
  "Mèche",
  "Saturne",
  "Cascade",
] as const
