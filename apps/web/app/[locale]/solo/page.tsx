import { setRequestLocale } from "next-intl/server"
import { SoloSetup } from "@/components/solo/SoloSetup"

type Props = { params: Promise<{ locale: string }> }

export default async function SoloPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SoloSetup />
}
