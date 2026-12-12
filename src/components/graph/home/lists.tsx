import { useMemo } from "react";

import { ROUTES } from "@/data/routes";
import { isUpcoming, posterUrl, type WorkNode } from "@/data/works";
import { WORK_GRAPHS } from "@/lib/graph/relations";
import { routeWorks } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon } from "@/lib/next-up";
import { daysUntil } from "@/lib/release-date";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Poster } from "../poster";
import { FOCUS, POSTER_ROW, ROWS } from "./shared";

// A work on home as it is in the works' tiles: one tile of poster, title
// (two lines' room) and year, lighting up as a whole on hover, framed while
// its card is open. What shows over the poster (a release) is part of its
// name.
export function HomeTile({
  work,
  selected,
  badge,
  dimmed = false,
  onOpen,
}: {
  work: WorkNode;
  selected: boolean;
  badge?: string;
  dimmed?: boolean;
  onOpen: (id: string) => void;
}) {
  const { titleOf } = useI18n();
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => onOpen(work.id)}
        aria-pressed={selected}
        aria-label={[titleOf(work), badge].filter(Boolean).join(" ")}
        title={titleOf(work)}
        className={cn(
          "flex w-full flex-col gap-2 rounded-item p-1 text-left transition-[opacity,background-color] duration-200 hover:bg-tint/8",
          selected && "bg-marquee/10 ring-1 ring-marquee/50",
          dimmed && "opacity-50",
          FOCUS,
        )}
      >
        <span className="relative block aspect-2/3 w-full overflow-hidden rounded-thumb bg-muted ring-1 ring-tint/10">
          <Poster work={work} compact />
          {badge && (
            <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-1 pt-3 pb-0.5 text-center font-mono text-xs whitespace-nowrap text-marquee tabular-nums">
              {badge}
            </span>
          )}
        </span>
        <span className="line-clamp-2 min-h-[2lh] px-0.5 text-xs/snug font-medium">
          {titleOf(work)}
        </span>
        <span className="px-0.5 font-mono text-xs text-muted-foreground tabular-nums">
          {work.releaseDate.slice(0, 4)}
        </span>
      </button>
    </li>
  );
}

export function Coming({
  selectedId,
  onOpen,
}: {
  selectedId: string | null;
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  const works = useMemo(() => comingSoon(12), []);
  return (
    <ol className={POSTER_ROW}>
      {works.map((work) => {
        const days = daysUntil(work);
        return (
          <HomeTile
            key={work.id}
            work={work}
            selected={work.id === selectedId}
            onOpen={onOpen}
            badge={
              days === null
                ? work.releaseDate.slice(0, 7).replace("-", ".")
                : days === 0
                  ? t.outToday
                  : t.inDays(days)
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
          large ? "min-h-16 p-3" : "min-h-11 p-2",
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
            <span className="absolute inset-0 bg-linear-to-r from-background/85 via-background/45 to-background/5" />
          </span>
        )}
        {/* Named by what it shows; how far through it is, in words, for
            screen readers. */}
        <Ring share={works.length > 0 ? seen / works.length : 0} />
        <span
          className={cn(
            "line-clamp-2 min-w-0 flex-1 [text-shadow:0_1px_6px_var(--background)]",
            large ? "text-xs font-medium" : "text-xs/tight font-medium",
          )}
        >
          {title}
          <span className="sr-only">({t.routeWatched(seen, works.length)})</span>
        </span>
        <span
          aria-hidden
          className="shrink-0 self-end font-mono text-xs text-muted-foreground tabular-nums"
        >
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
  // Two to a row, each row whole: on a computer, home's column shows only
  // the rows that fit, the rest wrapping out of sight rather than cut off.
  const rows = ROUTES.flatMap((route, i) => (i % 2 === 0 ? [ROUTES.slice(i, i + 2)] : []));
  return (
    <ul className={cn(ROWS, "gap-2")}>
      {rows.map((row) => (
        <li key={row[0].id} className="grid w-full shrink-0 grid-cols-2 gap-2">
          {row.map((route) => (
            <div key={route.id} className="min-w-0">
              {item(route)}
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
