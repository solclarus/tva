import { ArrowRight, ChevronRight, Play, type LucideIcon } from "lucide-react";
import * as m from "motion/react-m";

import type { Tally } from "@/lib/progress";
import { cn } from "@/lib/utils";

// Pieces every part of the home dashboard shares: its widget, the list
// that shows whole rows only, the focus ring and the fade it enters with.
import { toneOf } from "../icon-tones";

export const FOCUS = "focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

// A list in a widget. On a computer it shows only the whole rows that fit:
// the rest wrap into a second column, past the widget's edge and out of
// sight, rather than being cut in half. Its items are `w-full shrink-0`.
export const ROWS =
  "flex flex-col lg:min-h-0 lg:flex-1 lg:flex-wrap lg:content-start lg:gap-x-12 lg:overflow-hidden";

export const share = ({ watched, total }: Tally) => (total > 0 ? watched / total : 0);

// A fade alone: the columns fill the screen to its foot, so a rise would
// push past it for a moment.
export const ITEM = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.35 } },
} as const;

// One readout, straight on the ground: a heading with its links, a hairline
// under it, then what it shows. No frame of its own.
export function Widget({
  icon: Icon,
  title,
  actions = [],
  className,
  children,
}: {
  icon: typeof Play;
  title: string;
  actions?: Array<{ label: string; onClick: () => void }>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <m.section
      variants={ITEM}
      aria-label={title}
      className={cn(
        "flex min-w-0 shrink-0 flex-col gap-3 lg:min-h-0 lg:overflow-hidden",
        className,
      )}
    >
      <header className="flex items-center gap-2 border-b border-marquee/15 pb-1.5">
        <Icon
          className="size-3.5 text-marquee drop-shadow-[0_0_4px_currentColor]"
          style={toneOf(Icon)}
          aria-hidden
        />
        <h2 className="min-w-0 flex-1 truncate font-mono text-xs text-marquee">{title}</h2>
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full py-0.5 pr-1 pl-2 text-xs text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground",
              FOCUS,
            )}
          >
            {action.label}
            <ChevronRight className="size-3" aria-hidden />
          </button>
        ))}
      </header>
      {children}
    </m.section>
  );
}

// What a preview on home opens, said loudly enough to be seen as a way
// in: a lit pill that brightens, its arrow leaning on, while the preview
// (a `group`) is pointed at or focused.
export function OpenCue({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-marquee/50 bg-background/70 px-3.5 py-1.5 text-sm font-medium text-foreground shadow-[0_0_18px_rgb(92_214_255/0.18)] backdrop-blur transition-colors group-hover:border-marquee group-hover:bg-marquee/20 group-focus-visible:border-marquee group-focus-visible:bg-marquee/20">
      <Icon className="size-4 text-marquee" aria-hidden />
      {children}
      <ArrowRight
        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
        aria-hidden
      />
    </span>
  );
}
