import { ImageResponse } from "next/og"
import type { ReactNode } from "react"
import { OG_SIZE } from "@/lib/seo"
import { SITE_URL } from "@/lib/site"
import { MegaPetardMark } from "./MegaPetardMark"
import { loadOgFonts, OG_COLORS, sx, TEXT_FONT, TITLE_FONT } from "./ogKit"

const { ink, inkMuted, paper, danger } = OG_COLORS

/** The site's address, as printed at the foot of a share image. */
const HOST = new URL(SITE_URL).host

/**
 * A link preview (1200×630) in the ink look: a ruled double frame on paper,
 * the Méga-Pétard on a card at the left, the text at the right and the
 * site's address at the foot. `lines` are given one by one: the renderer
 * would lay a fragment's children out in a row.
 */
export async function shareImage(...lines: ReactNode[]) {
  return new ImageResponse(
    <div
      {...sx({
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 28,
        background: paper,
        color: ink,
        fontFamily: TEXT_FONT,
      })}
    >
      <div
        {...sx({
          display: "flex",
          flex: 1,
          padding: 10,
          border: `6px solid ${ink}`,
        })}
      >
        <div
          {...sx({
            display: "flex",
            flex: 1,
            alignItems: "center",
            gap: 64,
            padding: "0 64px",
            border: `2px solid ${ink}`,
          })}
        >
          <div
            {...sx({
              display: "flex",
              flex: "none",
              alignItems: "center",
              justifyContent: "center",
              width: 290,
              height: 430,
              border: `4px solid ${ink}`,
              borderRadius: 22,
              background: paper,
              boxShadow: `10px 10px 0 ${ink}`,
            })}
          >
            <MegaPetardMark width={190} height={393} />
          </div>
          <div
            {...sx({
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: 20,
            })}
          >
            {lines}
            <div
              {...sx({
                display: "flex",
                marginTop: 12,
                paddingTop: 16,
                borderTop: `2px solid ${ink}`,
                color: inkMuted,
                fontFamily: TITLE_FONT,
                fontSize: 30,
              })}
            >
              {HOST}
            </div>
          </div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadOgFonts() },
  )
}

/** Big title of a share image, in the small capitals of the site. */
export function OgTitle({
  children,
  size,
}: {
  children: string
  size: number
}) {
  return (
    <div
      {...sx({
        display: "flex",
        fontFamily: TITLE_FONT,
        fontSize: size,
        lineHeight: 1,
      })}
    >
      {children}
    </div>
  )
}

/** A line under the title: red small capitals, or muted italic text. */
export function OgLine({
  children,
  kind,
}: {
  children: string
  kind: "kicker" | "text"
}) {
  return (
    <div
      {...sx(
        kind === "kicker"
          ? {
              display: "flex",
              color: danger,
              fontFamily: TITLE_FONT,
              fontSize: 44,
              lineHeight: 1.15,
            }
          : {
              display: "flex",
              color: inkMuted,
              fontSize: 36,
              fontStyle: "italic",
              lineHeight: 1.3,
            },
      )}
    >
      {children}
    </div>
  )
}

/** A game code in a dashed box, letter-spaced like the code field. */
export function OgCode({ children }: { children: string }) {
  return (
    <div
      {...sx({
        display: "flex",
        alignSelf: "flex-start",
        padding: "8px 28px",
        border: `4px dashed ${ink}`,
        borderRadius: 14,
        fontFamily: TITLE_FONT,
        fontSize: 112,
        letterSpacing: 18,
        lineHeight: 1.1,
      })}
    >
      {children}
    </div>
  )
}

/** The Méga-Pétard on paper, square: the site's icons. */
export function iconImage(size: number) {
  return new ImageResponse(
    <div
      {...sx({
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: paper,
      })}
    >
      <MegaPetardMark
        width={size}
        height={size}
        viewBox="-14 14 236 236"
        weight={1.6}
      />
    </div>,
    { width: size, height: size },
  )
}
