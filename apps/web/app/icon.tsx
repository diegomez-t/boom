import { iconImage } from "@/components/og/images"

/** The site's icon: the Méga-Pétard on paper (tabs, bookmarks, the app). */
export const size = { width: 512, height: 512 }
export const contentType = "image/png"

export default function Icon() {
  return iconImage(size.width)
}
