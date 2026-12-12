import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";

import { FRANCHISE_META, posterUrl, releaseYear, type WorkNode } from "@/data/works";
import { useI18n } from "@/lib/i18n";
import { runtimeOf } from "@/lib/runtime";
import { cn } from "@/lib/utils";

import { FranchiseTag } from "./medium-badge";

// What a work's card is built from, shared with what shows a work the way
// its card does (home's next work).

// A work's own light behind its card: its poster, blurred and dim.
export function PosterWash({ work }: { work: WorkNode }) {
  return (
    <AnimatePresence initial={false}>
      <m.div
        key={work.id}
        className="absolute inset-0"
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {work.poster ? (
          <img
            src={posterUrl(work, "w154")}
            alt=""
            className="absolute inset-0 size-full scale-150 object-cover opacity-35 blur-3xl in-[.light]:opacity-20"
          />
        ) : (
          <div
            className={cn(
              "absolute inset-0 opacity-30 blur-3xl",
              FRANCHISE_META[work.franchise].colorClass,
            )}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-card/10 via-card/60 to-card/95" />
      </m.div>
    </AnimatePresence>
  );
}

// A fold-out's tab: quiet text with its count in a small badge, lit only
// while open.
export const TAB =
  "group inline-flex h-7 items-center gap-2 rounded-item px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none aria-expanded:bg-tint/10 aria-expanded:text-foreground";
export const TAB_COUNT =
  "rounded-item bg-tint/10 px-1 font-mono text-xs/4 tabular-nums text-foreground/80";

// What a work is, in a line: its franchise's tag, the MCU phase, the year
// and the running time.
export function WorkMeta({ work, className }: { work: WorkNode; className?: string }) {
  const { t } = useI18n();
  const runtime = runtimeOf(work);
  return (
    <span
      className={cn(
        "flex items-center gap-x-1 overflow-hidden text-xs whitespace-nowrap text-muted-foreground",
        className,
      )}
    >
      <FranchiseTag franchise={work.franchise} small />
      {work.phase !== undefined && <span>{t.phase(work.phase)}</span>}
      <span className="tabular-nums">· {releaseYear(work)}</span>
      {runtime && <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>}
    </span>
  );
}

// The light shade over a screen while a card stands over it, so the card
// reads first; the screen stays where it was under it.
export function CardShade() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 animate-in bg-shade duration-200 fade-in"
    />
  );
}
