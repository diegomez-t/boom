import styles from "./Stamp.module.css"

/**
 * The Contrordre stamp coming down on the banner: the card's struck ring in
 * ochre, slammed and lifted (CSS keyframes, skipped under reduced motion).
 * No word inside, as on the card. It never takes clicks or space.
 */
export function Stamp() {
  return (
    <span className={styles.stamp} aria-hidden="true" data-stamp>
      <svg className={styles.svg} viewBox="0 0 100 100">
        <circle className={styles.ring} cx="50" cy="50" r="42" />
        <circle className={styles.inner} cx="50" cy="50" r="35" />
        <path className={styles.strike} d="M25 75 L75 25" />
      </svg>
    </span>
  )
}
