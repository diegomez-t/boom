"use client"

import { ChevronDown } from "@getpapillon/papicons"
import styles from "./Select.module.css"

type Props<T extends string> = {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** A native select dressed like the other ink controls. */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.control}>
        <select
          className={styles.select}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className={styles.chevron}
          size={18}
          color="currentColor"
          aria-hidden="true"
        />
      </span>
    </label>
  )
}
