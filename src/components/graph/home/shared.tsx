import { ArrowRight, ChevronRight, Play, type LucideIcon } from "lucide-react";
import * as m from "motion/react-m";

import type { Tally } from "@/lib/progress";
import { cn } from "@/lib/utils";

// Pieces every part of the home dashboard shares: its widget, the list
// that shows whole rows only, the focus ring and the fade it enters with.
import { toneOf } from "../icon-tones";

export const FOCUS = "focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none";

// A list in a widget, one row under another. Its items are `w-full`.
export const ROWS = "flex flex-col";

export const share = ({ watched, total }: Tally) => (total > 0 ? watched / total : 0);

// A fade alone, as each block arrives.
export const ITEM = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.35 } },
} as const;

// One readout, a tile of home's bento: the same frame for every one, a
// heading with its links along its top, then what it shows. Plain, no
// blur behind it: the globe and the map move under none.
export function Widget({
  icon: Icon,
  title,
  actions = [],
  className,
  children,
  tool,
}: {
  icon: typeof Play;
  title: string;
  actions?: Array<{ label: string; onClick: () => void }>;
  className?: string;
  children: React.ReactNode;
  // Something of its own at the heading's end, such as Share.
  tool?: React.ReactNode;
}) {
  return (
    <m.section
      variants={ITEM}
      aria-label={title}
      className={cn(
        "flex min-w-0 shrink-0 flex-col gap-head overflow-hidden rounded-surface border border-tint/10 bg-card/55 p-4 lg:min-h-0",
        className,
      )}
    >
      <header className="flex items-center gap-2">
        <Icon className="size-4 text-marquee" style={toneOf(Icon)} aria-hidden />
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
        {tool}
      </header>
      {children}
    </m.section>
  );
}

// What a preview on home opens, said loudly enough to be seen as a way
// in: a lit pill that brightens, its arrow leaning on, while the preview
// (a `group`) is pointed at or focused.
// Up next's row of posters, each as wide as the next: four across a phone,
// as many as the width holds wider, the rest left off rather than wrapping
// (one row; any further row is hidden). Wider, each stops growing at 6.5rem
// and more fit instead, so the row never gets taller than its tile has room
// for.
export const POSTER_ROW =
  "grid grid-cols-4 grid-rows-1 auto-rows-[0] gap-x-1 overflow-hidden sm:grid-cols-[repeat(auto-fill,minmax(5.5rem,6.5rem))] sm:justify-between [&>li]:min-h-0 [&>li]:overflow-hidden";

export function OpenCue({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-marquee/50 bg-background/70 px-4 py-2 text-xs font-medium whitespace-nowrap text-foreground backdrop-blur transition-colors group-hover:border-marquee group-hover:bg-marquee/20 group-focus-visible:border-marquee group-focus-visible:bg-marquee/20">
      <Icon className="size-4 text-marquee" aria-hidden />
      {children}
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
        aria-hidden
      />
    </span>
  );
}
