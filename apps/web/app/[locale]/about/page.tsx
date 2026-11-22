import { setRequestLocale } from "next-intl/server"
import { ProsePage } from "@/components/site/Prose"

type Props = { params: Promise<{ locale: string }> }

export default async function AboutPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProsePage namespace="about" updated={false} />
}
