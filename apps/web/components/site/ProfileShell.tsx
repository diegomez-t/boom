"use client"

import type { ReactNode } from "react"
import { useEffect, useState } from "react"
import { AppShell } from "@/components/layout/AppShell"
import { ProfileDialog } from "@/components/profile/ProfileDialog"
import { loadProfile, type Profile, saveProfile } from "@/lib/profile"

/** AppShell for static pages: loads the stored profile and lets it be edited. */
export function ProfileShell({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => setProfile(loadProfile()), [])

  return (
    <AppShell profile={profile} onEditProfile={() => setEditing(true)}>
      {children}
      <ProfileDialog
        open={editing}
        initial={profile}
        onClose={() => setEditing(false)}
        onSave={(next) => {
          saveProfile(next)
          setProfile(next)
          setEditing(false)
        }}
      />
    </AppShell>
  )
}
