import type { ComponentPropsWithoutRef } from "react"
import styles from "./InkField.module.css"

type Props = Omit<ComponentPropsWithoutRef<"input">, "children"> & {
  label: string
}

export function InkField({ label, className, ...rest }: Props) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        className={[styles.input, className].filter(Boolean).join(" ")}
        {...rest}
      />
    </label>
  )
}
