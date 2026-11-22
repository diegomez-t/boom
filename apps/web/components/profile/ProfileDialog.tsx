"use client"

import { HUMAN_AVATAR_IDS, helloSchema } from "@boom/protocol"
import { useLocale, useTranslations } from "next-intl"
import { type ReactNode, useEffect, useState } from "react"
import { Avatar } from "@/components/avatar/Avatar"
import { InkButton } from "@/components/ink/InkButton"
import { InkDialog } from "@/components/ink/InkDialog"
import { InkField } from "@/components/ink/InkField"
import { AVATAR_CREDIT, AVATARS, type Locale } from "@/lib/avatars"
import type { Profile } from "@/lib/profile"
import { CREDITS } from "@/lib/site"
import styles from "./ProfileDialog.module.css"

const link = (href: string, chunks: ReactNode) => (
  <a className={styles.creditLink} href={href} target="_blank" rel="noopener">
    {chunks}
  </a>
)

type Props = {
  open: boolean
  initial: Profile | null
  onClose: () => void
  onSave: (profile: Profile) => void
}

export function ProfileDialog({ open, initial, onClose, onSave }: Props) {
  const t = useTranslations("profile")
  const locale = useLocale() as Locale
  const [name, setName] = useState("")
  const [avatar, setAvatar] = useState<Profile["avatar"]>(HUMAN_AVATAR_IDS[0])

  const initialName = initial?.name
  const initialAvatar = initial?.avatar
  useEffect(() => {
    if (!open) return
    setName(initialName ?? "")
    setAvatar(initialAvatar ?? HUMAN_AVATAR_IDS[0])
  }, [open, initialName, initialAvatar])

  const parsed = helloSchema.safeParse({ name, avatar })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (parsed.success)
      onSave({ name: parsed.data.name, avatar: parsed.data.avatar })
  }

  return (
    <InkDialog
      open={open}
      onClose={onClose}
      title={t("title")}
      closeLabel={t("close")}
    >
      <form className={styles.form} onSubmit={submit}>
        <InkField
          label={t("name")}
          value={name}
          maxLength={20}
          autoFocus
          autoComplete="nickname"
          onChange={(event) => setName(event.target.value)}
        />
        <fieldset className={styles.avatars}>
          <legend className={styles.legend}>{t("avatar")}</legend>
          <div className={styles.grid}>
            {HUMAN_AVATAR_IDS.map((id) => {
              const label =
                AVATARS.find((entry) => entry.id === id)?.name[locale] ?? id
              return (
                <label key={id} className={styles.choice}>
                  <input
                    type="radio"
                    name="avatar"
                    className={styles.radio}
                    value={id}
                    checked={avatar === id}
                    onChange={() => setAvatar(id)}
                  />
                  <span className={styles.face}>
                    <Avatar id={id} name={label} size="md" />
                  </span>
                </label>
              )
            })}
          </div>
          <p className={styles.credit}>
            {t.rich("avatarCredit", {
              dicebear: (chunks) => link(CREDITS.dicebear, chunks),
              source: (chunks) => link(AVATAR_CREDIT.source, chunks),
              licence: (chunks) => link(AVATAR_CREDIT.licenceUrl, chunks),
            })}
          </p>
        </fieldset>
        <InkButton type="submit" variant="primary" disabled={!parsed.success}>
          {t("save")}
        </InkButton>
      </form>
    </InkDialog>
  )
}
