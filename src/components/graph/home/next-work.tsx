import { CheckCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { isUpcoming, type WorkNode } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon, RECOMMENDED } from "@/lib/next-up";
import { cn } from "@/lib/utils";
import { toggleWatched } from "@/lib/watched";

import { WatchedToggle } from "../card-buttons";
import {
  BRIEF_FOOT,
  BRIEF_POSTER,
  BRIEF_TITLE,
  PosterWash,
  WorkMeta,
  WorkTabs,
} from "../card-parts";
import { Poster } from "../poster";
import type { WorkPanel } from "../use-card";
import { WorkTile } from "../work-row";
import { FOCUS, POSTER_ROW } from "./shared";

// The next work, as its brief card shows it, built of the same parts: the
// poster over its own blurred light, the title and what it is, then the
// tabs (each opening the card with its list out) and the watched switch.
// Anywhere on it but its own buttons opens the work's card (by keyboard,
// its poster or title), and it's framed while that card is open.
export function NextWork({
  work,
  selected = false,
  onOpen,
}: {
  work: WorkNode;
  selected?: boolean;
  onOpen: (id: string, panel?: WorkPanel) => void;
}) {
  const { t, titleOf, releaseIn } = useI18n();
  const before = useMemo(() => watchFirst(work.id, WORK_GRAPHS.all).length, [work.id]);
  // The work just marked, for a moment, so a slip can be taken back: the
  // next one takes its place at once, the undo where its tabs were.
  const [marked, setMarked] = useState<WorkNode | null>(null);
  useEffect(() => {
    if (!marked) return;
    const timer = setTimeout(() => setMarked(null), 6000);
    return () => clearTimeout(timer);
  }, [marked]);

  return (
    <div
      className={cn(
        // The card's own padding (see detail-panel.tsx).
        "relative isolate shrink-0 cursor-pointer overflow-hidden rounded-surface hud-glass p-3 transition-shadow hover:ring-1 hover:ring-tint/30 lg:p-4",
        selected && "ring-2 ring-marquee hover:ring-2 hover:ring-marquee",
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <PosterWash work={work} />
      </div>
      {/* The whole card, under its own buttons, opens the work: for a
          pointer only (the keyboard has its poster and title). */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => onOpen(work.id)}
        className="absolute inset-0 cursor-pointer"
      />
      <div className="pointer-events-none relative flex items-stretch gap-3 sm:gap-4 [&_button]:pointer-events-auto">
        <button
          type="button"
          onClick={() => onOpen(work.id)}
          aria-label={titleOf(work)}
          className={cn("relative block", BRIEF_POSTER, FOCUS)}
        >
          <Poster key={work.id} work={work} loading="eager" />
        </button>
        <span className="flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={() => onOpen(work.id)}
            className={cn("rounded-item text-left", BRIEF_TITLE, FOCUS)}
          >
            {titleOf(work)}
          </button>
          <WorkMeta work={work} className="mt-1" />
          <span className={BRIEF_FOOT}>
            {marked ? (
              <output className="flex h-7 min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <span className="min-w-0 truncate">{t.homeMarked(titleOf(marked))}</span>
                <button
                  type="button"
                  onClick={() => {
                    toggleWatched(marked.id);
                    setMarked(null);
                  }}
                  className={cn(
                    "shrink-0 rounded-item px-2 py-0.5 text-marquee transition-colors hover:bg-tint/10",
                    FOCUS,
                  )}
                >
                  {t.undo}
                </button>
              </output>
            ) : (
              <WorkTabs
                work={work}
                before={before}
                panel={null}
                onTogglePanel={(panel) => onOpen(work.id, panel)}
              />
            )}
            {/* The card's own switch: marking it moves home on to the next.
                Not out yet (everything out watched), how long until it is. */}
            {isUpcoming(work) ? (
              <span className="shrink-0 font-mono text-sm text-marquee tabular-nums">
                {releaseIn(work)}
              </span>
            ) : (
              <WatchedToggle work={work} onToggled={(on) => on && setMarked(work)} />
            )}
          </span>
        </span>
      </div>
    </div>
  );
}

// Everything out watched, and nothing more announced: the next work's
// card keeps its place and size, saying so.
export function CaughtUp() {
  const { t } = useI18n();
  return (
    <div className="relative isolate flex shrink-0 items-center gap-3 overflow-hidden rounded-surface hud-glass p-3 sm:gap-4 lg:p-4">
      <span className="grid h-28 w-[4.7rem] shrink-0 place-items-center rounded-thumb bg-marquee/8 ring-1 ring-marquee/30">
        <CheckCheck className="size-6 text-marquee" aria-hidden />
      </span>
      <span className="text-base/snug font-semibold text-balance">{t.homeCaughtUp}</span>
    </div>
  );
}

export function UpNext({
  index,
  watched,
  onOpen,
  selectedId,
}: {
  index: number;
  watched: ReadonlySet<string>;
  selectedId: string | null;
  onOpen: (id: string) => void;
}) {
  const { t, releaseIn } = useI18n();
  const caughtUp = index >= RECOMMENDED.length;
  // Everything out watched, the card shows the soonest to come: then what
  // comes out after it. Else what's left after the next. Neither, what's
  // been watched, so the row never empties.
  const coming = caughtUp ? comingSoon(13).slice(1) : [];
  const ahead = caughtUp
    ? []
    : RECOMMENDED.slice(index + 1)
        .filter((work) => !watched.has(work.id) && !isUpcoming(work))
        .slice(0, 12);
  const lately = coming.length === 0 && ahead.length === 0;
  const works =
    coming.length > 0
      ? coming
      : ahead.length > 0
        ? ahead
        : RECOMMENDED.filter((work) => watched.has(work.id))
            .slice(-12)
            .reverse();
  if (works.length === 0) return null;
  return (
    <ol
      aria-label={coming.length > 0 ? t.upcoming : lately ? t.homeWatchedLately : t.homeThen}
      className={POSTER_ROW}
    >
      {works.map((work) => (
        <WorkTile
          key={work.id}
          work={work}
          poster
          selected={work.id === selectedId}
          dimmed={isUpcoming(work) && coming.length === 0}
          onSelect={onOpen}
          badge={coming.length > 0 ? releaseIn(work) : undefined}
        />
      ))}
    </ol>
  );
}
