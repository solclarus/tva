import { Check } from "lucide-react";
import * as m from "motion/react-m";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Marking several works at once: floats above the command bar while it's
// on, saying how many works were switched (or, with none, how it works),
// and Done to leave; every switch is already kept.
export function SelectionBar({ count, onDone }: { count: number; onDone: () => void }) {
  const { t } = useI18n();
  return (
    <m.div
      role="toolbar"
      aria-label={count > 0 ? t.bulkChanges(count) : t.bulkHint}
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center gap-2 rounded-full hud-glass p-2 pl-4 sm:bottom-28 lg:bottom-6"
    >
      <output
        className={cn(
          "min-w-0 flex-1 truncate text-xs tabular-nums",
          count > 0 ? "font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {count > 0 ? t.bulkChanges(count) : t.bulkHint}
      </output>
      <button
        type="button"
        onClick={onDone}
        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-marquee px-4 py-2 text-xs font-medium whitespace-nowrap text-background transition-colors hover:bg-marquee/90 focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
      >
        <Check className="size-4" aria-hidden />
        {t.bulkDone}
      </button>
    </m.div>
  );
}
