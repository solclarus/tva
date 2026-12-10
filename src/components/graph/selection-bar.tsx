import { Eye, EyeOff, X } from "lucide-react";
import * as m from "motion/react-m";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// What to do with the works picked in the list. Floats above the command
// bar while picking: ✕ to stop at the start, then how many are picked (or
// how to pick, with none yet), then one mark saying what it does: watched,
// or, when every picked work already is, back to unwatched; and ✕ again on
// its own to the right.
export function SelectionBar({
  count,
  allWatched,
  onToggle,
  onDone,
}: {
  count: number;
  allWatched: boolean;
  onToggle: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const Icon = allWatched ? EyeOff : Eye;
  return (
    <m.div
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center gap-2 sm:bottom-28 lg:bottom-6"
    >
      <div
        role="toolbar"
        aria-label={t.selectedCount(count)}
        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full hud-glass p-1.5"
      >
        <button
          type="button"
          onClick={onDone}
          aria-label={t.selectStop}
          title={t.selectStop}
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-tint/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
        >
          <X className="size-4" />
        </button>
        <output
          className={cn(
            "min-w-0 flex-1 truncate text-xs tabular-nums",
            count > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
          )}
        >
          {count > 0 ? t.selectedCount(count) : t.selectHint}
        </output>
        <button
          type="button"
          onClick={onToggle}
          disabled={count === 0}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40",
            allWatched
              ? "text-foreground ring-1 ring-tint/25 hover:bg-tint/10"
              : "bg-marquee text-background shadow-[0_0_14px_-2px_var(--marquee)] hover:bg-marquee/90",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
          {allWatched ? t.unmarkSelected : t.markSelected}
        </button>
      </div>
      {/* Stopping again, on its own beside the bar, where the thumb ends. */}
      <button
        type="button"
        onClick={onDone}
        aria-label={t.selectStop}
        title={t.selectStop}
        className="flex size-11 shrink-0 items-center justify-center rounded-full hud-glass text-foreground transition-colors hover:text-marquee focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
      >
        <X className="size-4" />
      </button>
    </m.div>
  );
}
