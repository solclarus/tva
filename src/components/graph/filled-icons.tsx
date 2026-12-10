// Filled icons for a card's properties, drawn as solid shapes in the
// current color with their details cut darker, as an issue tracker's are.
// lucide draws only outlines.

type IconProps = { className?: string; style?: React.CSSProperties };

// Details drawn over the fill: a shade, so they read as cut into it.
const CUT = "rgb(0 0 0 / 0.42)";

function Svg({ className, style, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className} style={style}>
      {children}
    </svg>
  );
}

// The kind: a triangle, a circle and a square.
export function ShapesFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 1.2 11.9 7.6H4.1Z" />
      <circle cx="4.6" cy="11.6" r="3.2" />
      <rect x="8.8" y="8.4" width="6.4" height="6.4" rx="1.2" />
    </Svg>
  );
}

// The franchise: books on a shelf, one leaning.
export function LibraryFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="1.2" y="1.8" width="3" height="12.4" rx="0.8" />
      <rect x="5.2" y="1.8" width="3" height="12.4" rx="0.8" />
      <path d="M9.1 3.4 11.9 2.6l3.1 11.3-2.8.8Z" />
    </Svg>
  );
}

// An Earth: a globe, its lines cut in.
export function EarthFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="6.8" />
      <g fill="none" stroke={CUT} strokeWidth="1.1">
        <ellipse cx="8" cy="8" rx="2.9" ry="6.6" />
        <path d="M1.4 8h13.2M2.4 4.6h11.2M2.4 11.4h11.2" />
      </g>
    </Svg>
  );
}

// The release: a calendar page, its days cut in.
export function CalendarFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="0.8" width="1.8" height="3.4" rx="0.9" />
      <rect x="10.2" y="0.8" width="1.8" height="3.4" rx="0.9" />
      <rect x="1.2" y="2.6" width="13.6" height="12.4" rx="2.2" />
      <g fill={CUT}>
        <rect x="1.2" y="5.6" width="13.6" height="1.1" />
        <rect x="3.8" y="8.4" width="2" height="2" rx="0.4" />
        <rect x="7" y="8.4" width="2" height="2" rx="0.4" />
        <rect x="10.2" y="8.4" width="2" height="2" rx="0.4" />
        <rect x="3.8" y="11.4" width="2" height="2" rx="0.4" />
        <rect x="7" y="11.4" width="2" height="2" rx="0.4" />
      </g>
    </Svg>
  );
}

// The running time: a clock face, its hands cut in.
export function ClockFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="6.9" />
      <path
        d="M8 4.2V8l2.6 1.7"
        fill="none"
        stroke={CUT}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Streaming: a screen playing, on its stand.
export function ScreenFilled(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="0.8" y="1.6" width="14.4" height="10" rx="2" />
      <rect x="5" y="13.4" width="6" height="1.6" rx="0.8" />
      <rect x="7.2" y="11" width="1.6" height="3" />
      <path d="M6.6 4.4v4.4l3.8-2.2Z" fill={CUT} />
    </Svg>
  );
}
