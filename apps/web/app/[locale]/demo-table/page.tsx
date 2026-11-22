import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { DemoTable } from "./DemoTable"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Temporary, unlinked look at the game screen against 5 bots (removed in Task 8). */
export default async function DemoTablePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <main>
      <DemoTable />
    </main>
  )
}
