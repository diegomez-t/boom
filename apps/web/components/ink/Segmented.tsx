"use client"

import { type ReactNode, useId } from "react"
import styles from "./Segmented.module.css"

type Option<T extends string> = { value: T; label: ReactNode }

type Props<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name of the group. */
  label?: string
  /** Narrower options, for icon-only toolbars. */
  compact?: boolean
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: Props<T>) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={styles.group}
      data-compact={compact || undefined}
    >
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            className={styles.input}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span className={styles.text}>{option.label}</span>
        </label>
      ))}
    </div>
  )
}
