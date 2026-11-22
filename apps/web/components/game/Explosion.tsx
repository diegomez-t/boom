import styles from "./Explosion.module.css"

/** A star of `points` spikes between two radii, around the centre. */
function star(points: number, outer: number, inner: number): string {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner * (i % 4 === 1 ? 1 : 0.8)
    const angle = (Math.PI * i) / points - Math.PI / 2
    const x = (radius * Math.cos(angle)).toFixed(1)
    const y = (radius * Math.sin(angle)).toFixed(1)
    return `${i === 0 ? "M" : "L"}${x} ${y}`
  })
  return `${corners.join(" ")} Z`
}

const FLASH = star(11, 46, 24)
const CORE = star(11, 26, 14)
const RAYS =
  "M0 -49 V-58 M35 -35 l6 -6 M49 0 h9 M35 35 l6 6 M0 49 v9 M-35 35 l-6 6 M-49 0 h-9 M-35 -35 l-6 -6"

/**
 * The burst over an exploded player's chip: a danger-red flash outlined in
 * ink that blows up and fades (CSS keyframes, skipped under reduced motion).
 * It ends invisible and never takes clicks or space.
 */
export function Explosion() {
  return (
    <span className={styles.burst} aria-hidden="true" data-explosion>
      <svg className={styles.svg} viewBox="-60 -60 120 120">
        <path className={styles.flash} d={FLASH} />
        <path className={styles.core} d={CORE} />
        <path className={styles.rays} d={RAYS} />
      </svg>
    </span>
  )
}
