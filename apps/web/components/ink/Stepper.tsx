"use client"

import styles from "./Stepper.module.css"

type Props = {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  label: string
  decrementLabel: string
  incrementLabel: string
}

export function Stepper({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  decrementLabel,
  incrementLabel,
}: Props) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)))
  return (
    <fieldset className={styles.stepper}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.control}>
        <button
          type="button"
          className={styles.button}
          aria-label={decrementLabel}
          disabled={value <= min}
          onClick={() => set(value - step)}
        >
          −
        </button>
        <output className={styles.value} aria-live="polite">
          {value}
        </output>
        <button
          type="button"
          className={styles.button}
          aria-label={incrementLabel}
          disabled={value >= max}
          onClick={() => set(value + step)}
        >
          +
        </button>
      </div>
    </fieldset>
  )
}
