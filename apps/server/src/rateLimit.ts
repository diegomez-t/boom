const LIMIT = 20
const WINDOW_MS = 1000

const hits = new Map<string, number[]>()

export function allow(socketId: string, now: number): boolean {
  const recent = (hits.get(socketId) ?? []).filter((t) => now - t < WINDOW_MS)
  const allowed = recent.length < LIMIT
  if (allowed) recent.push(now)
  hits.set(socketId, recent)
  return allowed
}

export function forget(socketId: string) {
  hits.delete(socketId)
}
