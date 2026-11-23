import { iconImage } from "@/components/og/images"

/** The home-screen icon on Apple devices, which round its corners. */
export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return iconImage(size.width)
}
