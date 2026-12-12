import { CheckCheck, ListOrdered, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { isUpcoming, type WorkNode } from "@/data/works";
import { charactersIn } from "@/lib/characters";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon, RECOMMENDED } from "@/lib/next-up";
import { daysUntil } from "@/lib/release-date";
import { runtimeOf } from "@/lib/runtime";
import { cn } from "@/lib/utils";
import { toggleWatched } from "@/lib/watched";

import { WatchedStatus } from "../card-buttons";
import { PosterWash, TAB, TAB_COUNT } from "../detail-panel";
import { toneOf } from "../icon-tones";
import { FranchiseTag } from "../medium-badge";
import { Poster } from "../poster";
import { HomeTile } from "./lists";
import { FOCUS, POSTER_ROW } from "./shared";

// The next work, as its card shows it (the brief card): the poster over
// its own blurred light, the title and what it is, then what to watch
// first, its cast, and the watched switch. A tab opens the card.
export function NextWork({ work, onOpen }: { work: WorkNode; onOpen: (id: string) => void }) {
  const { t, titleOf } = useI18n();
  const runtime = runtimeOf(work);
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
    <div className="relative isolate shrink-0 overflow-hidden rounded-surface hud-glass px-4 py-3">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <PosterWash work={work} />
      </div>
      <div className="flex items-stretch gap-3 sm:gap-4">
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
        <span className="flex min-w-0 flex-1 flex-col">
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
          <span className="mt-1 flex items-center gap-x-2 overflow-hidden text-xs whitespace-nowrap text-muted-foreground">
            <FranchiseTag franchise={work.franchise} small />
            {work.phase !== undefined && <span>{t.phase(work.phase)}</span>}
            <span className="tabular-nums">· {work.releaseDate.slice(0, 4)}</span>
            {runtime && <span className="tabular-nums">· {t.duration(runtime.minutes)}</span>}
          </span>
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
            {/* The card's own switch: marking it moves home on to the next. */}
            <button
              type="button"
              onClick={() => {
                toggleWatched(work.id);
                setMarked(work);
              }}
              aria-pressed={false}
              aria-label={t.markWatched(titleOf(work))}
              title={t.watched}
              className="inline-flex h-7 shrink-0 items-center justify-center gap-2 rounded-item border border-tint/12 pr-3 pl-2 text-xs text-muted-foreground transition-colors hover:border-tint/25 hover:bg-tint/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-marquee focus-visible:outline-none"
            >
              <WatchedStatus watched={false} />
              <span aria-hidden>{t.watched}</span>
            </button>
          </span>
        </span>
      </div>
    </div>
  );
}

// Everything out watched: the next work's card keeps its place and size,
// saying so, with what comes out next, a way into its card.
export function CaughtUp({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, titleOf } = useI18n();
  const [coming] = comingSoon(1);
  const days = coming ? daysUntil(coming) : null;
  return (
    <div className="relative isolate flex shrink-0 items-stretch gap-3 overflow-hidden rounded-surface hud-glass px-4 py-3 sm:gap-4">
      <span className="grid h-28 w-[4.7rem] shrink-0 place-items-center rounded-thumb bg-marquee/8 ring-1 ring-marquee/30">
        <CheckCheck className="size-6 text-marquee" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base/snug font-semibold text-balance">{t.homeCaughtUp}</span>
        {coming && (
          <button
            type="button"
            onClick={() => onOpen(coming.id)}
            className={cn(
              "mt-auto flex min-w-0 items-center gap-2 rounded-item py-1 text-left text-xs text-muted-foreground transition-colors hover:text-foreground",
              FOCUS,
            )}
          >
            <span className="shrink-0">{t.homeNextOut}</span>
            <span className="min-w-0 truncate font-medium text-foreground">{titleOf(coming)}</span>
            {days !== null && days >= 0 && (
              <span className="shrink-0 font-mono text-marquee tabular-nums">
                {days === 0 ? t.outToday : t.inDays(days)}
              </span>
            )}
          </button>
        )}
      </span>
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
  const { t } = useI18n();
  // What's left to watch after the next, as many as fit and as large as
  // what's coming: what's already watched is skipped.
  const ahead = RECOMMENDED.slice(index + 1)
    .filter((work) => !watched.has(work.id))
    .slice(0, 12);
  // Nothing left ahead: what's been watched, so the row never empties.
  const lately = ahead.length === 0;
  const works = lately
    ? RECOMMENDED.filter((work) => watched.has(work.id))
        .slice(-12)
        .reverse()
    : ahead;
  if (works.length === 0) return null;
  return (
    <ol aria-label={lately ? t.homeWatchedLately : t.homeThen} className={POSTER_ROW}>
      {works.map((work) => (
        <HomeTile
          key={work.id}
          work={work}
          selected={work.id === selectedId}
          dimmed={isUpcoming(work)}
          onOpen={onOpen}
        />
      ))}
    </ol>
  );
}
