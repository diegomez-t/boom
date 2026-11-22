import { setRequestLocale } from "next-intl/server"

type Props = { params: Promise<{ locale: string }> }

/** Provisional home: the real one comes with the lobby. */
export default async function HomePage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <main>
      <h1>Boom</h1>
    </main>
  )
}
