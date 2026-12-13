import { CheckCheck, ListOrdered, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { isUpcoming, type WorkNode } from "@/data/works";
import { charactersIn } from "@/lib/characters";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon, RECOMMENDED } from "@/lib/next-up";
import { cn } from "@/lib/utils";
import { toggleWatched } from "@/lib/watched";

import { WatchedToggle } from "../card-buttons";
import { PosterWash, TAB, TAB_COUNT, WorkMeta } from "../card-parts";
import { toneOf } from "../icon-tones";
import { Poster } from "../poster";
import { WorkTile } from "../work-row";
import { FOCUS, POSTER_ROW } from "./shared";

// The next work, as its card shows it (the brief card): the poster over
// its own blurred light, the title and what it is, then what to watch
// first, its cast, and the watched switch. Anywhere on it but its own
// buttons opens the work's card (by keyboard, its poster or title), and
// it's framed while that card is open, as a poster is.
export function NextWork({
  work,
  selected = false,
  onOpen,
}: {
  work: WorkNode;
  selected?: boolean;
  onOpen: (id: string) => void;
}) {
  const { t, titleOf, releaseIn } = useI18n();
  const before = useMemo(() => watchFirst(work.id, WORK_GRAPHS.all).length, [work.id]);
  const castCount = useMemo(() => charactersIn(work.id).length, [work.id]);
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
        "relative isolate shrink-0 cursor-pointer overflow-hidden rounded-surface hud-glass px-4 py-3 transition-shadow hover:ring-1 hover:ring-tint/30",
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
          className={cn(
            "relative block h-28 w-[4.7rem] shrink-0 overflow-hidden rounded-thumb bg-muted shadow-lg ring-1 shadow-black/50 ring-tint/15",
            FOCUS,
          )}
        >
          <Poster key={work.id} work={work} loading="eager" />
        </button>
        {/* A container, so the watched button drops its name where the
            column is too narrow for it and the tabs both (a phone in
            English). */}
        <span className="@container flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={() => onOpen(work.id)}
            className={cn(
              "line-clamp-2 rounded-item text-left text-base/snug font-semibold hover:underline hover:decoration-tint/40 hover:underline-offset-4",
              FOCUS,
            )}
          >
            {titleOf(work)}
          </button>
          <WorkMeta work={work} className="mt-1" />
          <span className="mt-auto flex h-7 items-center justify-between gap-2 pt-2">
            {marked ? (
              <output className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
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
              <span className="flex min-w-0 items-center gap-2">
                {before > 0 ? (
                  <button
                    type="button"
                    onClick={() => onOpen(work.id)}
                    title={`${t.watchFirst} · ${t.watchFirstCount(before)}`}
                    className={TAB}
                  >
                    <ListOrdered className="size-4" style={toneOf(ListOrdered)} aria-hidden />
                    <span className={TAB_COUNT}>{before}</span>
                    <span className="sr-only">{t.watchFirstCount(before)}</span>
                  </button>
                ) : (
                  <span className="inline-flex h-7 min-w-0 items-center gap-2 px-2 text-xs whitespace-nowrap text-muted-foreground">
                    <ListOrdered className="size-4 shrink-0" aria-hidden />
                    {t.homeNoPrereq}
                  </span>
                )}
                {castCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpen(work.id)}
                    title={`${t.characters} · ${castCount}`}
                    className={TAB}
                  >
                    <Users className="size-4" style={toneOf(Users)} aria-hidden />
                    <span className={TAB_COUNT}>{castCount}</span>
                    <span className="sr-only">{t.characters}</span>
                  </button>
                )}
              </span>
            )}
            {/* The card's own switch: marking it moves home on to the next.
                Not out yet (everything out watched), how long until it is. */}
            {isUpcoming(work) ? (
              <span className="shrink-0 font-mono text-sm text-marquee tabular-nums">
                {releaseIn(work)}
              </span>
            ) : (
              <WatchedToggle
                work={work}
                labeled
                shrinks
                onToggled={(on) => on && setMarked(work)}
              />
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
    <div className="relative isolate flex shrink-0 items-center gap-3 overflow-hidden rounded-surface hud-glass px-4 py-3 sm:gap-4">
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
