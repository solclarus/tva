import { createPortal } from "react-dom";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The drawing, as in the boot screen's markup, 320 across by 120: where
// each branch leaves the timeline and the work at its tip, and the works
// along the timeline. A light runs the timeline's length (10 to 310) every
// `PERIOD` seconds; each work and branch takes its turn as it passes.
const PERIOD = 3.2;
const passes = (x: number) => `${(((x - 10) / 300) * PERIOD).toFixed(2)}s`;
const BRANCHES = [
  { d: "M80 60C92 44 108 28 128 28H150", from: 80, tip: [150, 28] },
  { d: "M160 60C172 77 188 94 208 94H230", from: 160, tip: [230, 94] },
  { d: "M240 60C252 45 268 30 288 30H310", from: 240, tip: [310, 30] },
];
// A branch's window across the drawing, in percent (see index.html).
const WINDOW = 22.5;
const WORKS_AT = [40, 80, 120, 160, 200, 240, 280];

// While a screen (or its globe) loads: the boot screen's own picture, a
// timeline drawn across, its works lighting in order and branches leaving
// them, so moving between screens looks like starting the app. Its rules
// live in index.html on .tva-loader, inline there for the boot screen; the
// drawing is kept the same as the boot screen's markup.
export function ScreenLoader({ className, fill = true }: { className?: string; fill?: boolean }) {
  const { t } = useI18n();
  const loader = (
    <output
      className={cn(
        // The boot screen's own measures, so the picture doesn't move as
        // the one hands over to the other.
        "tva-loader pointer-events-none flex flex-col items-center justify-center gap-4 font-mono text-xs/[1.4] font-medium text-marquee",
        fill && "fixed inset-0 z-60 hud-ground",
        className,
      )}
    >
      {/* Filled in the ground's own color, so the timeline stops at each
          work's ring. */}
      <div
        className="art"
        aria-hidden
        style={{ "--ground": "var(--canvas)", "--branch": "var(--ember)" } as React.CSSProperties}
      >
        <i className="axis" />
        {BRANCHES.map(({ d, from }) => (
          <div
            key={d}
            className="branch"
            style={
              {
                left: `${from / 3.2}%`,
                width: `${WINDOW}%`,
                "--back": `${WINDOW}%`,
                "--d": passes(from),
              } as React.CSSProperties
            }
          >
            <svg
              viewBox="0 0 320 120"
              fill="none"
              stroke="currentColor"
              style={{ width: `${10000 / WINDOW}%`, left: `${(-from / 3.2 / WINDOW) * 100}%` }}
            >
              <path d={d} strokeWidth="1.5" />
            </svg>
          </div>
        ))}
        {BRANCHES.map(({ d, from, tip }) => (
          <i
            key={d}
            className="tip"
            style={
              {
                left: `${tip[0] / 3.2}%`,
                top: `${tip[1] / 1.2}%`,
                "--d": passes(from),
              } as React.CSSProperties
            }
          />
        ))}
        {WORKS_AT.map((x) => (
          <i
            key={x}
            className="work"
            style={{ left: `${x / 3.2}%`, "--d": passes(x) } as React.CSSProperties}
          >
            <b />
          </i>
        ))}
        <div className="run">
          <i />
        </div>
      </div>
      <span className="name">TVA</span>
      <span className="sub">TIMELINE VIEWING ASSISTANT</span>
      <span className="status">{t.loading}</span>
    </output>
  );
  // Filling, it covers the whole window, the sidebar and the bars included,
  // as the boot screen does: in the screen's own room it would sit off to
  // one side of where the boot screen drew it. Drawn on the page itself,
  // since the screen's room moves what's fixed inside it.
  return fill ? createPortal(loader, document.body) : loader;
}
