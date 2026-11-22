/** localStorage helpers that never throw (private mode, quota, SSR, bad data). */

export function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function readJson<T>(
  key: string,
  parse: (value: unknown) => T | null,
  storage: Storage | null = defaultStorage(),
): T | null {
  try {
    const raw = storage?.getItem(key)
    if (raw == null) return null
    return parse(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeJson(
  key: string,
  value: unknown,
  storage: Storage | null = defaultStorage(),
): void {
  try {
    storage?.setItem(key, JSON.stringify(value))
  } catch {
    // storage unavailable: persistence is best effort
  }
}
