import { useMemo } from "react";

import { ROUTES } from "@/data/routes";
import { isUpcoming, posterUrl } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { routeWorks } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon } from "@/lib/next-up";
import { daysUntil, formatRelease } from "@/lib/release-date";
import { totalRuntime } from "@/lib/runtime";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { WorkTile } from "../work-row";
import { FOCUS, POSTER_ROW, ROWS } from "./shared";

export function Coming({
  selectedId,
  onOpen,
}: {
  selectedId: string | null;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const works = useMemo(() => comingSoon(12), []);
  return (
    <ol className={POSTER_ROW}>
      {works.map((work) => {
        const days = daysUntil(work);
        return (
          <WorkTile
            key={work.id}
            work={work}
            poster
            selected={work.id === selectedId}
            onSelect={onOpen}
            badge={
              days === null ? formatRelease(work, locale) : days === 0 ? t.outToday : t.inDays(days)
            }
          />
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

// The routes, each a ring of how far through it the viewer is, its name,
// and its works' posters in a row, those watched lit, so a route shows what
// it holds. Home's narrow column takes them small; the records page large.
export function RouteRows({
  onPick,
  size = "small",
}: {
  onPick: (id: string) => void;
  size?: "small" | "large";
}) {
  const { t, locale } = useI18n();
  const watched = useWatched();
  const large = size === "large";
  const item = (route: (typeof ROUTES)[number]) => {
    // Routes span every kind of work, whatever the map's filters.
    const works = routeWorks(route, WORK_GRAPHS.all).filter((w) => !isUpcoming(w));
    const seen = works.filter((w) => watched.has(w.id)).length;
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
        </span>
        {/* At the right end, darkened as the left is, so it reads over any
            picture. */}
        <span aria-hidden className="shrink-0 font-mono text-xs text-foreground/85 tabular-nums">
          {seen}/{works.length}
        </span>
      </button>
    );
  };
  if (large) {
    return (
      <ul className="grid gap-2 md:grid-cols-2">
        {ROUTES.map((route) => (
          <li key={route.id} className="min-w-0">
            {item(route)}
          </li>
        ))}
      </ul>
    );
  }
  // One to a row, each named in full: home's column is narrow.
  return (
    <ul className={cn(ROWS, "gap-2")}>
      {ROUTES.map((route) => (
        <li key={route.id} className="w-full min-w-0">
          {item(route)}
        </li>
      ))}
    </ul>
  );
}
