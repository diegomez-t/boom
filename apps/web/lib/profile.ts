import { type HumanAvatarId, helloSchema, randomAvatar } from "@boom/protocol"
import { readJson, writeJson } from "./storage"

export type Profile = { name: string; avatar: HumanAvatarId }

const KEY = "boom:profile"

function parseProfile(value: unknown): Profile | null {
  const parsed = helloSchema.safeParse(value)
  if (parsed.success)
    return { name: parsed.data.name, avatar: parsed.data.avatar }
  // An avatar that no longer exists (e.g. the former animals) costs only the
  // avatar: the name is kept with a random face, saved by loadProfile.
  const renamed = helloSchema.safeParse({
    ...(typeof value === "object" ? value : {}),
    avatar: randomAvatar(),
  })
  return renamed.success
    ? { name: renamed.data.name, avatar: renamed.data.avatar }
    : null
}

const raw = (value: unknown) => value

export function loadProfile(storage?: Storage): Profile | null {
  const profile = storage
    ? readJson(KEY, parseProfile, storage)
    : readJson(KEY, parseProfile)
  const stored = storage ? readJson(KEY, raw, storage) : readJson(KEY, raw)
  // A face drawn for a former avatar is saved, so it stays the same.
  if (profile && (stored as { avatar?: unknown })?.avatar !== profile.avatar) {
    saveProfile(profile, storage)
  }
  return profile
}

export function saveProfile(profile: Profile, storage?: Storage): void {
  if (storage) writeJson(KEY, profile, storage)
  else writeJson(KEY, profile)
}
