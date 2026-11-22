export type Rng = () => number
export type Clock = () => number

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1, rng)
    const tmp = result[i] as T
    result[i] = result[j] as T
    result[j] = tmp
  }
  return result
}

export function pickIndex(length: number, rng: Rng): number {
  return Math.min(Math.floor(rng() * length), length - 1)
}
