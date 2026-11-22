"use client"

import { useState } from "react"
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
 * The burst over an exploded player's chip or my out panel: a danger-red
 * flash outlined in ink that blows up and fades (CSS keyframes, hidden under
 * reduced motion). It never takes clicks or space, and leaves once played:
 * nothing stays behind to stretch the band it sits in.
 */
export function Explosion() {
  const [done, setDone] = useState(false)
  if (done) return null
  return (
    <span
      className={styles.burst}
      aria-hidden="true"
      data-explosion
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setDone(true)
      }}
    >
      <svg className={styles.svg} viewBox="-60 -60 120 120">
        <path className={styles.flash} d={FLASH} />
        <path className={styles.core} d={CORE} />
        <path className={styles.rays} d={RAYS} />
      </svg>
    </span>
  )
}
