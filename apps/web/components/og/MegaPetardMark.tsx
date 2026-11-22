import { OG_COLORS } from "./ogKit"

/** Where the body's right-hand shading starts and ends (x of each line). */
const SHADING = [110, 114, 117.5, 121, 124, 127]

// The body's top is an ellipse (cx 100, cy 112, rx 30, ry 8) and its
// bottom a curve from (70, 232) to (130, 232) dipping to 242 in the middle:
// the shading lines are cut to fit between them, as the card's clip path does.
const top = (x: number) => 112 + 8 * Math.sqrt(1 - ((x - 100) / 30) ** 2)
const bottom = (x: number) => {
  const t = (x - 70) / 60
  return 232 + 20 * t * (1 - t)
}
const shading = SHADING.map(
  (x) => `M${x} ${top(x).toFixed(1)} V${bottom(x).toFixed(1)}`,
).join(" ")

/**
 * The Méga-Pétard of the cards, for the share images and icons: the same
 * lit stick of dynamite, drawn with plain strokes because the image renderer
 * runs no SVG filter (no hand-drawn wobble) and reads no CSS.
 */
export function MegaPetardMark({
  width,
  height,
  viewBox = "44 14 118 244",
  weight = 1,
}: {
  width: number
  height: number
  viewBox?: string
  /** Line thickness factor: thicker for the icons, read small. */
  weight?: number
}) {
  const { ink, paper, danger } = OG_COLORS
  const w = (value: number) => String(value * weight)
  return (
    <svg
      width={width}
      height={height}
      viewBox={viewBox}
      fill="none"
      stroke={ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g strokeWidth={w(1)}>
        <path d="M52 242 H150" />
        <path d="M60 247 H142" />
        <path d="M70 252 H130" />
      </g>
      <path
        d="M70 112 V232 Q100 242 130 232 V112"
        fill={paper}
        strokeWidth={w(2.6)}
      />
      <ellipse
        cx="100"
        cy="112"
        rx="30"
        ry="8"
        fill={paper}
        strokeWidth={w(2.6)}
      />
      <ellipse cx="100" cy="112" rx="18" ry="4.5" strokeWidth={w(1.2)} />
      <path d={shading} strokeWidth={w(1.1)} />
      <path d="M73 120 V236" strokeWidth={w(0.8)} />
      <path d="M70 140 Q100 149 130 140" strokeWidth={w(2)} />
      <path d="M70 146 Q100 155 130 146" strokeWidth={w(1)} />
      <path d="M70 204 Q100 213 130 204" strokeWidth={w(2)} />
      <path d="M70 210 Q100 219 130 210" strokeWidth={w(1)} />
      <path
        d="M84 162 L116 162 L116 192 L84 192 Z"
        fill={paper}
        strokeWidth={w(1.2)}
      />
      <path d="M88 172 H112 M92 180 H108" stroke={danger} strokeWidth={w(2)} />
      <path
        d="M100 108 C 98 92, 118 84, 112 68 C 108 58, 116 52, 120 48"
        strokeWidth={w(2.2)}
      />
      <path d="M101 100 l3 -2 M108 86 l3 -1 M112 74 l3 0" strokeWidth={w(1)} />
      <g stroke={danger}>
        <path
          d="M121 47 L121 26 M121 47 L139 34 M121 47 L145 50 M121 47 L137 63 M121 47 L104 33"
          strokeWidth={w(2.2)}
        />
        <path
          d="M121 47 L130 30 M121 47 L142 42 M121 47 L109 25"
          strokeWidth={w(1.2)}
        />
      </g>
      <g fill={danger} stroke="none">
        <circle cx="148" cy="28" r="2" />
        <circle cx="100" cy="22" r="1.6" />
        <circle cx="152" cy="62" r="1.8" />
      </g>
    </svg>
  )
}
