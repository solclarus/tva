import { ROUTES } from "@/data/routes";
import { isUpcoming, posterUrl } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { routeWorks, watchFirst } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon } from "@/lib/next-up";
import { totalRuntime } from "@/lib/runtime";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Poster } from "../poster";
import { FOCUS, ROWS } from "./shared";

// Every work with its day set, soonest first. The soonest counts what's
// left to watch before it by its route where one leads to it, so the count
// matches the route's own. `skip`: the one Up next already shows.
export function Coming({
  selectedId,
  onOpen,
  onOpenRoute,
  skip,
}: {
  selectedId: string | null;
  onOpen: (id: string) => void;
  onOpenRoute: (id: string) => void;
  skip?: string;
}) {
  const { t, titleOf, releaseIn } = useI18n();
  const watched = useWatched();
  const works = comingSoon(Infinity).filter((w) => !w.releasePrecision && w.id !== skip);
  const soonest = works[0];
  const route = soonest && ROUTES.find((r) => r.goal === soonest.id);
  const before = !soonest
    ? []
    : route
      ? routeWorks(route, WORK_GRAPHS.all)
      : watchFirst(soonest.id, WORK_GRAPHS.all).map((step) => step.work);
  const left = before.filter((w) => !watched.has(w.id) && !isUpcoming(w));
  const { minutes } = totalRuntime(left);
  return (
    <ol className="-mx-2 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
      {works.map((work, i) => {
        const first = i === 0;
        return (
          <li key={work.id}>
            <button
              type="button"
              onClick={() => (first && route ? onOpenRoute(route.id) : onOpen(work.id))}
              className={cn(
                "flex w-full items-center gap-3 rounded-item px-2 py-1.5 text-left transition-colors hover:bg-tint/10",
                work.id === selectedId && "bg-marquee/10",
                FOCUS,
              )}
            >
              <span className="relative h-14 w-9.5 shrink-0 overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/15">
                <Poster work={work} compact />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-xs font-medium">{titleOf(work)}</span>
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    first ? "text-marquee" : "text-muted-foreground",
                  )}
                >
                  {releaseIn(work)}
                </span>
                {first && (
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {left.length === 0
                      ? t.comingAllSet
                      : (route ? t.comingRoute : t.comingBefore)(left.length, t.duration(minutes))}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Ring({ share, size = 28 }: { share: number; size?: number }) {
  const r = size / 2 - 3;
  const length = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} aria-hidden className="shrink-0 -rotate-90 text-marquee">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={3}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={`${length * share} ${length}`}
        className="transition-[stroke-dasharray] duration-700"
      />
    </svg>
  );
}

// The routes, each over its goal's (or last work's) poster: a ring of how
// far through it the viewer is, its name, and where it goes on from.
export function RouteRows({
  onPick,
  scroll = false,
}: {
  onPick: (id: string) => void;
  // Every one, scrolling within its tile (on a computer).
  scroll?: boolean;
}) {
  const { t, locale, titleOf } = useI18n();
  const watched = useWatched();
  const item = (route: (typeof ROUTES)[number]) => {
    // Routes span every kind of work, whatever the map's filters.
    const works = routeWorks(route, WORK_GRAPHS.all).filter((w) => !isUpcoming(w));
    const seen = works.filter((w) => watched.has(w.id)).length;
    const next = works.find((w) => !watched.has(w.id));
    const { minutes } = totalRuntime(works);
    const title = locale === "ja" ? route.titleJa : route.title;
    // Set against its goal, or else where it ends: the work it builds to.
    const face =
      routeWorks(route, WORK_GRAPHS.all).find((w) => w.id === route.goal) ??
      [...works].reverse().find((w) => w.poster);
    return (
      <button
        type="button"
        onClick={() => onPick(route.id)}
        className={cn(
          "group relative isolate flex w-full items-center gap-2 overflow-hidden rounded-item bg-tint/5 text-left ring-1 ring-tint/10 transition-shadow hover:ring-tint/25",
          "min-h-16 p-3",
          FOCUS,
        )}
      >
        {face?.poster && (
          <span aria-hidden className="absolute inset-0 -z-10">
            <img
              src={posterUrl(face, "w185")}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full scale-125 object-cover object-[50%_30%] opacity-70 blur-[1px] saturate-90 transition-opacity duration-300 group-hover:opacity-90 in-[.light]:opacity-30"
            />
            <span className="absolute inset-0 bg-linear-to-r from-background/85 via-background/35 to-background/80" />
          </span>
        )}
        {/* Named by what it shows; how far through it is, in words, for
            screen readers. */}
        <Ring share={works.length > 0 ? seen / works.length : 0} />
        {/* Its name, and under it how long the whole route runs. */}
        <span className="flex min-w-0 flex-1 flex-col gap-1 [text-shadow:0_1px_6px_var(--background)]">
          <span className="line-clamp-2 text-xs/tight font-medium">
            {title}
            <span className="sr-only">({t.routeWatched(seen, works.length)})</span>
          </span>
          {minutes > 0 && (
            <span className="text-xs text-foreground/70 tabular-nums">{t.duration(minutes)}</span>
          )}
          {/* Where it goes on from: its first work not yet watched. */}
          {next && (
            <span className="truncate text-xs text-foreground/70">
              {t.routeNext(titleOf(next))}
            </span>
          )}
        </span>
        {/* At the right end, darkened as the left is, so it reads over any
            picture. */}
        <span aria-hidden className="shrink-0 font-mono text-xs text-foreground/85 tabular-nums">
          {seen}/{works.length}
        </span>
      </button>
    );
  };
  // One to a row, each named in full: home's column is narrow.
  return (
    <ul
      className={cn(
        ROWS,
        "gap-2",
        scroll && "lg:-mx-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-1",
      )}
    >
      {ROUTES.map((route) => (
        <li key={route.id} className="w-full min-w-0">
          {item(route)}
        </li>
      ))}
    </ul>
  );
}
