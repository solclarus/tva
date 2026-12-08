import { Check } from "lucide-react";
import { useMemo } from "react";

import { ROUTES } from "@/data/routes";
import { isUpcoming, type WorkNode } from "@/data/works";
import { WORK_BY_ID, WORK_GRAPHS } from "@/lib/graph/relations";
import { routeWorks } from "@/lib/graph/watch-order";
import { useI18n } from "@/lib/i18n";
import { comingSoon } from "@/lib/next-up";
import { daysUntil } from "@/lib/release-date";
import { cn } from "@/lib/utils";
import { useWatched } from "@/lib/watched";

import { Poster } from "../poster";
import { FOCUS } from "./shared";

export function PosterTile({
  work,
  seen = false,
  badge,
  className,
  onOpen,
}: {
  work: WorkNode;
  seen?: boolean;
  badge?: string;
  className?: string;
  onOpen: (id: string) => void;
}) {
  const { t, titleOf } = useI18n();
  return (
    <button
      type="button"
      onClick={() => onOpen(work.id)}
      // Whatever shows over it is part of its name.
      aria-label={[titleOf(work), seen && `(${t.watched})`, badge].filter(Boolean).join(" ")}
      title={titleOf(work)}
      className={cn(
        "relative aspect-2/3 shrink-0 overflow-hidden rounded-thumb ring-1 ring-tint/15 transition hover:shadow-[0_0_14px_-3px_var(--marquee)] hover:ring-marquee/60",
        FOCUS,
        className,
      )}
    >
      <Poster work={work} compact />
      {seen && (
        <span className="absolute top-0.5 right-0.5 flex size-3.5 items-center justify-center rounded-full bg-marquee text-background">
          <Check className="size-2.5" strokeWidth={3} aria-hidden />
        </span>
      )}
      {badge && (
        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-1 pt-3 pb-0.5 text-center font-mono text-[0.6875rem] whitespace-nowrap text-marquee tabular-nums">
          {badge}
        </span>
      )}
    </button>
  );
}

export function Coming({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useI18n();
  const works = useMemo(() => comingSoon(4), []);
  return (
    // Below a computer's columns, as wide as a phone's at most, so a tablet's
    // width doesn't blow the posters up.
    <ol className="grid max-w-md grid-cols-4 gap-2 lg:max-w-none">
      {works.map((work) => {
        const days = daysUntil(work);
        return (
          <li key={work.id}>
            <PosterTile
              work={work}
              onOpen={onOpen}
              className="w-full"
              badge={
                days === null
                  ? work.releaseDate.slice(0, 7).replace("-", ".")
                  : days === 0
                    ? t.outToday
                    : t.inDays(days)
              }
            />
          </li>
        );
      })}
    </ol>
  );
}

export function Recent({
  watched,
  onOpen,
}: {
  watched: ReadonlySet<string>;
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  const recent = [...watched]
    .slice(-8)
    .reverse()
    .flatMap((id) => WORK_BY_ID.get(id) ?? []);
  if (recent.length === 0)
    return <p className="text-xs text-muted-foreground">{t.homeRecentNone}</p>;
  return (
    <ol className="grid max-w-md grid-cols-8 gap-1 lg:max-w-none">
      {recent.map((work) => (
        <li key={work.id}>
          <PosterTile work={work} onOpen={onOpen} className="w-full" />
        </li>
      ))}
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
        className="drop-shadow-[0_0_4px_currentColor] transition-[stroke-dasharray] duration-700"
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
  const shown = large ? 10 : 5;
  return (
    <ul className={cn("grid gap-1.5", large ? "gap-2 md:grid-cols-2" : "grid-cols-2")}>
      {ROUTES.map((route) => {
        // Routes span every kind of work, whatever the map's filters.
        const works = routeWorks(route, WORK_GRAPHS.all).filter((w) => !isUpcoming(w));
        const seen = works.filter((w) => watched.has(w.id)).length;
        const title = locale === "ja" ? route.titleJa : route.title;
        return (
          <li key={route.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onPick(route.id)}
              className={cn(
                "flex w-full flex-col gap-1.5 rounded-item bg-tint/5 text-left transition-colors hover:bg-tint/9",
                large ? "p-3" : "p-1.5",
                FOCUS,
              )}
            >
              {/* Named by what it shows; how far through it is, in words, for
                  screen readers. */}
              <span className="flex w-full items-center gap-2">
                <Ring share={works.length > 0 ? seen / works.length : 0} />
                <span
                  className={cn(
                    "line-clamp-2 min-w-0 flex-1",
                    large ? "text-sm font-medium" : "text-[0.6875rem]/tight",
                  )}
                >
                  {title}
                  <span className="sr-only">({t.routeWatched(seen, works.length)})</span>
                </span>
                {large && (
                  <span
                    aria-hidden
                    className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums"
                  >
                    {seen}/{works.length}
                  </span>
                )}
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex items-center gap-1",
                  // Home fits a computer's screen without scrolling: there
                  // the posters wait for a tall one.
                  !large && "lg:hidden lg:[@media(min-height:1000px)]:flex",
                )}
              >
                {works.slice(0, shown).map((work) => (
                  <span
                    key={work.id}
                    className={cn(
                      "relative shrink-0 overflow-hidden rounded-xs ring-1",
                      large ? "h-12 w-8" : "h-7 w-4.5",
                      watched.has(work.id)
                        ? "ring-marquee/70"
                        : "opacity-40 ring-tint/15 grayscale",
                    )}
                  >
                    <Poster work={work} compact />
                  </span>
                ))}
                {works.length > shown && (
                  <span className="pl-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                    +{works.length - shown}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
